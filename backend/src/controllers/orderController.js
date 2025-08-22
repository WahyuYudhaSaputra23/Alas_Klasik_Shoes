const { validationResult } = require("express-validator");
const Order = require("../models/Order");
const OrderItem = require("../models/OrderItem");
const Service = require("../models/Service");
const { ValidationError } = require("../utils/errorHandler");
const { catchAsync } = require("../middlewares/errorMiddleware");

// Get all orders (admin sees all, customers see their own)
const getAllOrders = catchAsync(async (req, res, next) => {
  const {
    page = 1,
    limit = 10,
    search = "",
    status = "",
    payment_status = "",
    start_date = "",
    end_date = "",
  } = req.query;

  // If user is customer, filter by their phone number
  const options = {
    page: parseInt(page),
    limit: parseInt(limit),
    search,
    status,
    payment_status,
    start_date,
    end_date,
  };

  // For customers, only show their own orders (if we had customer login)
  // For now, this is admin-only endpoint

  const result = await Order.findAll(options);

  res.status(200).json({
    status: "success",
    data: {
      orders: result.orders,
      pagination: {
        total: result.total,
        page: result.page,
        totalPages: result.totalPages,
        limit: parseInt(limit),
      },
    },
  });
});

// Get single order
const getOrder = catchAsync(async (req, res, next) => {
  const order = await Order.findById(req.params.id);

  res.status(200).json({
    status: "success",
    data: {
      order,
    },
  });
});

// Get order by order number (public endpoint for customers)
const getOrderByNumber = catchAsync(async (req, res, next) => {
  const order = await Order.findByOrderNumber(req.params.orderNumber);

  res.status(200).json({
    status: "success",
    data: {
      order,
    },
  });
});

// Get orders by customer email (public endpoint for customers)
const getOrdersByCustomerEmail = catchAsync(async (req, res, next) => {
  const { email } = req.params;
  const { page = 1, limit = 10, status = "" } = req.query;

  const result = await Order.findByCustomerEmail(email, {
    page: parseInt(page),
    limit: parseInt(limit),
    status,
  });

  res.status(200).json({
    status: "success",
    data: {
      orders: result.orders,
      pagination: {
        total: result.total,
        page: result.page,
        totalPages: result.totalPages,
        limit: parseInt(limit),
      },
    },
  });
});

// Create new order (public endpoint)
const createOrder = catchAsync(async (req, res, next) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError(
      "Invalid input data: " +
        errors
          .array()
          .map((err) => err.msg)
          .join(", ")
    );
  }

  let {
    customer_name,
    customer_email,
    customer_phone,
    customer_address,
    service_id,
    shoe_type,
    shoe_brand,
    shoe_color,
    shoe_size,
    perfume_type,
    special_notes,
    pickup_date,
    pickup_time_slot,
    total_price,
    delivery_fee,
    payment_method,
    payment_status,
    items, // New field for multiple items
  } = req.body;

  // Parse items if it's a JSON string (from FormData)
  if (typeof items === "string") {
    try {
      items = JSON.parse(items);
    } catch (error) {
      throw new ValidationError(
        "Invalid items format: must be valid JSON array"
      );
    }
  }

  // Handle payment proof file upload
  let payment_proof = null;
  if (req.file) {
    payment_proof = `payment-proofs/${req.file.filename}`;
  }

  let orderData = {
    customer_name,
    customer_email,
    customer_phone,
    customer_address,
    shoe_type: shoe_type || "shoes",
    shoe_brand,
    shoe_color,
    shoe_size,
    pickup_date,
    pickup_time_slot,
    total_price: total_price || 0,
    delivery_fee: delivery_fee || 0,
    payment_method,
    payment_proof,
    payment_status: payment_status || "unpaid",
  };

  // Handle multiple items or single item (backward compatibility)
  if (items && Array.isArray(items) && items.length > 0) {
    // Multiple items mode
    let calculatedTotal = 0;
    const validatedItems = [];

    for (const item of items) {
      // Verify service exists and get price
      const service = await Service.findById(item.service_id);
      if (!service.is_active) {
        throw new ValidationError(`Service ${service.name} is not available`);
      }

      validatedItems.push({
        service_id: item.service_id,
        perfume_type: item.perfume_type,
        special_notes: item.special_notes,
        price: service.price,
      });

      calculatedTotal += service.price;
    }
    orderData.perfume_type = validatedItems[0]?.perfume_type || null;
    orderData.special_notes = validatedItems[0]?.special_notes || null;
    orderData.items = validatedItems;
    orderData.total_price = calculatedTotal;
  } else {
    // Single item mode (backward compatibility)
    if (!service_id) {
      throw new ValidationError(
        "service_id is required when items array is not provided"
      );
    }

    // Verify service exists and get price
    const service = await Service.findById(service_id);
    if (!service.is_active) {
      throw new ValidationError("Selected service is not available");
    }

    orderData.service_id = service_id;
    orderData.perfume_type = perfume_type;
    orderData.special_notes = special_notes;
    orderData.total_price = total_price || service.price;
  }

  const newOrder = await Order.create(orderData);

  res.status(201).json({
    status: "success",
    data: {
      order: newOrder,
    },
  });
});

// Update order (admin only)
const updateOrder = catchAsync(async (req, res, next) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError(
      "Invalid input data: " +
        errors
          .array()
          .map((err) => err.msg)
          .join(", ")
    );
  }

  const updateData = req.body;

  // Handle payment proof file upload
  if (req.file) {
    updateData.payment_proof = `payment-proofs/${req.file.filename}`;
  }

  // If service_id is being updated, recalculate total_price
  if (updateData.service_id) {
    const service = await Service.findById(updateData.service_id);
    updateData.total_price = service.price;
  }

  const updatedOrder = await Order.update(req.params.id, updateData);

  res.status(200).json({
    status: "success",
    data: {
      order: updatedOrder,
    },
  });
});

// Update order status (admin only)
const updateOrderStatus = catchAsync(async (req, res, next) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError(
      "Invalid input data: " +
        errors
          .array()
          .map((err) => err.msg)
          .join(", ")
    );
  }

  const { status } = req.body;

  // Validate status
  const validStatuses = Order.getStatusOptions();
  if (!validStatuses.includes(status)) {
    throw new ValidationError(
      `Invalid status. Valid options: ${validStatuses.join(", ")}`
    );
  }

  const updatedOrder = await Order.updateStatus(req.params.id, status);

  res.status(200).json({
    status: "success",
    data: {
      order: updatedOrder,
    },
  });
});

// Update payment status (admin only)
const updatePaymentStatus = catchAsync(async (req, res, next) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError(
      "Invalid input data: " +
        errors
          .array()
          .map((err) => err.msg)
          .join(", ")
    );
  }

  const { payment_status } = req.body;

  // Validate payment status
  const validStatuses = Order.getPaymentStatusOptions();
  if (!validStatuses.includes(payment_status)) {
    throw new ValidationError(
      `Invalid payment status. Valid options: ${validStatuses.join(", ")}`
    );
  }

  const updatedOrder = await Order.updatePaymentStatus(
    req.params.id,
    payment_status
  );

  res.status(200).json({
    status: "success",
    data: {
      order: updatedOrder,
    },
  });
});

// Upload payment proof (customers can upload for their own orders)
const uploadPaymentProof = catchAsync(async (req, res, next) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError(
      "Invalid input data: " +
        errors
          .array()
          .map((err) => err.msg)
          .join(", ")
    );
  }

  // Check if file was uploaded
  if (!req.file) {
    throw new ValidationError("Payment proof file is required");
  }

  // Check if order exists
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new NotFoundError("Order not found");
  }

  const updateData = {
    payment_proof: `payment-proofs/${req.file.filename}`,
    payment_status: "pending_verification",
  };

  const updatedOrder = await Order.update(req.params.id, updateData);

  res.status(200).json({
    status: "success",
    data: {
      order: updatedOrder,
    },
    message: "Payment proof uploaded successfully",
  });
});

// Cancel order (customers can cancel their own orders with restrictions)
const cancelOrder = catchAsync(async (req, res, next) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError(
      "Invalid input data: " +
        errors
          .array()
          .map((err) => err.msg)
          .join(", ")
    );
  }

  // Check if order exists
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new NotFoundError("Order not found");
  }

  // Check if user can cancel this order (for customers, check email match if provided)
  if (req.user && req.user.role === "customer") {
    if (order.customer_email !== req.user.email) {
      throw new ValidationError("You can only cancel your own orders");
    }
  }

  // Check if order can be cancelled
  if (order.status === "completed") {
    throw new ValidationError("Cannot cancel completed orders");
  }

  if (order.status === "cancelled") {
    throw new ValidationError("Order is already cancelled");
  }

  // Allow cancellation for all statuses except completed and cancelled
  const updatedOrder = await Order.updateStatus(req.params.id, "cancelled");

  res.status(200).json({
    status: "success",
    data: {
      order: updatedOrder,
    },
    message: "Order cancelled successfully",
  });
});

// Cancel order by customer (without authentication, using email verification)
const cancelOrderByCustomer = catchAsync(async (req, res, next) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError(
      "Invalid input data: " +
        errors
          .array()
          .map((err) => err.msg)
          .join(", ")
    );
  }

  const { customer_email } = req.body;

  // Check if order exists
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new NotFoundError("Order not found");
  }

  // Verify customer email matches the order
  if (!customer_email || order.customer_email !== customer_email) {
    throw new ValidationError(
      "Invalid customer email or you can only cancel your own orders"
    );
  }

  // Check if order can be cancelled
  if (order.status === "completed") {
    throw new ValidationError("Cannot cancel completed orders");
  }

  if (order.status === "cancelled") {
    throw new ValidationError("Order is already cancelled");
  }

  // Allow cancellation for all statuses except completed and cancelled
  const updatedOrder = await Order.updateStatus(req.params.id, "cancelled");

  res.status(200).json({
    status: "success",
    data: {
      order: updatedOrder,
    },
    message: "Order cancelled successfully",
  });
});

// Delete order (admin only)
const deleteOrder = catchAsync(async (req, res, next) => {
  const result = await Order.delete(req.params.id);

  res.status(200).json({
    status: "success",
    message: result.message,
  });
});

// Get order statistics (admin only)
const getOrderStatistics = catchAsync(async (req, res, next) => {
  const statistics = await Order.getStatistics();

  res.status(200).json({
    status: "success",
    data: {
      statistics,
    },
  });
});

// Get orders trend (admin only)
const getOrdersTrend = catchAsync(async (req, res, next) => {
  const { days = 7 } = req.query;
  const trend = await Order.getOrdersTrend(parseInt(days));

  res.status(200).json({
    status: "success",
    data: {
      trend,
    },
  });
});

// Get order status options
const getOrderStatusOptions = catchAsync(async (req, res, next) => {
  const statusOptions = Order.getStatusOptions();
  const paymentStatusOptions = Order.getPaymentStatusOptions();

  res.status(200).json({
    status: "success",
    data: {
      order_statuses: statusOptions,
      payment_statuses: paymentStatusOptions,
    },
  });
});

module.exports = {
  getAllOrders,
  getOrder,
  getOrderByNumber,
  getOrdersByCustomerEmail,
  createOrder,
  updateOrder,
  updateOrderStatus,
  updatePaymentStatus,
  deleteOrder,
  getOrderStatistics,
  getOrdersTrend,
  getOrderStatusOptions,
  uploadPaymentProof,
  cancelOrder,
  cancelOrderByCustomer,
};
