const express = require("express");
const router = express.Router();
const orderController = require("../controllers/orderController");
const { authenticate, authorize } = require("../middlewares/authMiddleware");
const {
  uploadSingle,
  handleUploadError,
} = require("../middlewares/uploadMiddleware");
const { body, param, query } = require("express-validator");

// Validation rules
const createOrderValidation = [
  body("pickup_time_slot")
    .optional()
    .matches(/^\d{2}:\d{2}\s*-\s*\d{2}:\d{2}$/)
    .withMessage("Pickup time slot must be in HH:mm-HH:mm format"),

  body("customer_name")
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Customer name must be between 2 and 100 characters"),
  body("customer_email")
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage("Please provide a valid email"),
  body("customer_phone")
    .matches(/^[+]?[\d\s\-()]+$/)
    .withMessage("Please provide a valid phone number"),
  body("customer_address")
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage("Address must not exceed 200 characters"),

  // Support both single service_id (backward compatibility) and items array
  body("service_id")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Service ID must be a positive integer"),
  // Validation for items array (new multiple items support)
  body("items")
    .optional()
    .custom((value, { req }) => {
      // Handle both JSON string (from FormData) and direct array
      let items = value;
      if (typeof value === "string") {
        try {
          items = JSON.parse(value);
        } catch (error) {
          throw new Error("Items must be a valid JSON array");
        }
      }

      if (!Array.isArray(items) || items.length === 0) {
        throw new Error("Items must be an array with at least one item");
      }

      // Validate each item
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (
          !item.service_id ||
          !Number.isInteger(Number(item.service_id)) ||
          Number(item.service_id) < 1
        ) {
          throw new Error(
            `Item ${i + 1}: service_id must be a positive integer`
          );
        }
      }

      return true;
    }),

  body("shoe_type")
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage("Shoe type must be between 2 and 50 characters"),
  body("shoe_brand")
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage("Shoe brand must not exceed 50 characters"),
  body("shoe_color")
    .optional()
    .trim()
    .isLength({ max: 30 })
    .withMessage("Shoe color must not exceed 30 characters"),
  body("special_notes")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("Special notes must not exceed 500 characters"),
  body("pickup_date")
    .optional()
    .isISO8601()
    .withMessage("Pickup date must be a valid date"),
  // Custom validation to ensure either service_id or items is provided
  body().custom((value, { req }) => {
    const hasServiceId = req.body.service_id;

    // Handle items that might be JSON string (from FormData) or direct array
    let hasItems = false;
    if (req.body.items) {
      if (Array.isArray(req.body.items)) {
        hasItems = req.body.items.length > 0;
      } else if (typeof req.body.items === "string") {
        try {
          const parsedItems = JSON.parse(req.body.items);
          hasItems = Array.isArray(parsedItems) && parsedItems.length > 0;
        } catch (error) {
          // Invalid JSON string
          hasItems = false;
        }
      }
    }

    if (!hasServiceId && !hasItems) {
      throw new Error("Either service_id or items array must be provided");
    }

    return true;
  }),
];

const updateOrderValidation = [
  body("customer_name")
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Customer name must be between 2 and 100 characters"),
  body("customer_email")
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage("Please provide a valid email"),
  body("customer_phone")
    .optional()
    .matches(/^[+]?[\d\s\-()]+$/)
    .withMessage("Please provide a valid phone number"),
  body("customer_address")
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage("Address must not exceed 200 characters"),
  body("shoe_type")
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage("Shoe type must be between 2 and 50 characters"),
  body("shoe_brand")
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage("Shoe brand must not exceed 50 characters"),
  body("shoe_color")
    .optional()
    .trim()
    .isLength({ max: 30 })
    .withMessage("Shoe color must not exceed 30 characters"),
  body("special_notes")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("Special notes must not exceed 500 characters"),
  body("pickup_date")
    .optional()
    .isISO8601()
    .withMessage("Pickup date must be a valid date"),
];

const updateStatusValidation = [
  body("status")
    .isIn([
      "pending",
      "pickup",
      "processing",
      "qc",
      "siap_dikirim",
      "completed",
      "cancelled",
    ])
    .withMessage(
      "Status must be pending, pickup, processing, qc, siap_dikirim, completed, or cancelled"
    ),
  body("notes")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("Notes must not exceed 500 characters"),
];

const updatePaymentStatusValidation = [
  body("payment_status")
    .isIn(["unpaid", "pending_verification", "paid"])
    .withMessage(
      "Payment status must be unpaid, pending_verification, or paid"
    ),
  body("amount_paid")
    .optional()
    .isFloat({ min: 0 })
    .withMessage("Amount paid must be a positive number"),
];

const orderIdValidation = [
  param("id")
    .isInt({ min: 1 })
    .withMessage("Order ID must be a positive integer"),
];

const orderNumberValidation = [
  param("orderNumber")
    .matches(/^ORD-\d{8}-\d{4}$/)
    .withMessage("Invalid order number format"),
];

const statusFilterValidation = [
  query("status")
    .optional()
    .isIn(["pending", "pickup", "processing", "completed", "cancelled"])
    .withMessage(
      "Status must be pending, pickup, processing, completed, or cancelled"
    ),
];

const paymentStatusFilterValidation = [
  query("payment_status")
    .optional()
    .isIn(["unpaid", "pending_verification", "paid"])
    .withMessage(
      "Payment status must be unpaid, pending_verification, or paid"
    ),
];

// Routes
router.get(
  "/",
  authenticate,
  authorize("admin", "employee"),
  statusFilterValidation,
  paymentStatusFilterValidation,
  orderController.getAllOrders
);
router.get(
  "/stats",
  authenticate,
  authorize("admin", "employee"),
  orderController.getOrderStatistics
);
router.get(
  "/by-number/:orderNumber",
  orderNumberValidation,
  orderController.getOrderByNumber
);
router.get("/customer/:email", orderController.getOrdersByCustomerEmail);
router.get("/:id", authenticate, orderIdValidation, orderController.getOrder);
router.post(
  "/",
  uploadSingle("payment_proof"),
  handleUploadError,
  createOrderValidation,
  orderController.createOrder
);
// Customer can upload payment proof for their own orders
router.put(
  "/:id/payment-proof",
  uploadSingle("payment_proof"),
  handleUploadError,
  orderIdValidation,
  orderController.uploadPaymentProof
);

// Customer can cancel their own orders (without auth, using email verification)
router.put(
  "/:id/cancel",
  orderIdValidation,
  orderController.cancelOrderByCustomer
);

// Admin/Employee routes
router.put(
  "/:id",
  authenticate,
  authorize("admin", "employee"),
  uploadSingle("payment_proof"),
  handleUploadError,
  orderIdValidation,
  updateOrderValidation,
  orderController.updateOrder
);
router.put(
  "/:id/status",
  authenticate,
  authorize("admin", "employee"),
  orderIdValidation,
  updateStatusValidation,
  orderController.updateOrderStatus
);
router.put(
  "/:id/payment",
  authenticate,
  authorize("admin", "employee"),
  orderIdValidation,
  updatePaymentStatusValidation,
  orderController.updatePaymentStatus
);
router.delete(
  "/:id",
  authenticate,
  authorize("admin"),
  orderIdValidation,
  orderController.deleteOrder
);

module.exports = router;
