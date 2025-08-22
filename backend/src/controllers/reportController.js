const Order = require("../models/Order");
const Service = require("../models/Service");
const User = require("../models/User");
const { catchAsync } = require("../middlewares/errorMiddleware");

// Get dashboard summary (admin only)
const getSummary = catchAsync(async (req, res, next) => {
  // Get order statistics
  const orderStats = await Order.getStatistics();

  // Get service count
  const { services } = await Service.findAll({ page: 1, limit: 1000 });
  const activeServicesCount = services.filter((s) => s.is_active).length;

  // Get user count
  const { users } = await User.findAll(1, 1000);
  const customerCount = users.filter((u) => u.role === "customer").length;
  const summary = {
    total_orders: parseInt(orderStats.total_orders) || 0,
    completed_orders: parseInt(orderStats.completed_orders) || 0,
    processing_orders: parseInt(orderStats.processing_orders) || 0,
    pending_orders: parseInt(orderStats.pending_orders) || 0,
    cancelled_orders: parseInt(orderStats.cancelled_orders) || 0,
    total_revenue: parseFloat(orderStats.total_revenue) || 0,
    today_revenue: parseFloat(orderStats.today_revenue) || 0,
    weekly_revenue: parseFloat(orderStats.weekly_revenue) || 0,
    monthly_revenue: parseFloat(orderStats.monthly_revenue) || 0,
    average_order_value: parseFloat(orderStats.average_order_value) || 0,
    total_customers: customerCount,
    active_services: activeServicesCount,
    completion_rate:
      orderStats.total_orders > 0
        ? (
            (orderStats.completed_orders / orderStats.total_orders) *
            100
          ).toFixed(1)
        : 0,
  };

  res.status(200).json({
    status: "success",
    data: {
      summary,
    },
  });
});

// Get orders trend data (admin only)
const getTrend = catchAsync(async (req, res, next) => {
  const { days = 7 } = req.query;

  const database = require("../config/database");
  const pool = database.getPool();
  // Get trend data directly from database with correct column names
  const [trend] = await pool.execute(
    `
    SELECT 
      DATE(created_at) as date,
      COUNT(*) as order_count,
      SUM(CASE WHEN payment_status = 'paid' THEN (total_price + COALESCE(delivery_fee, 0)) ELSE 0 END) as revenue
    FROM orders 
    WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
    GROUP BY DATE(created_at)
    ORDER BY date ASC
  `,
    [parseInt(days)]
  );

  console.log("Raw trend data from DB:", trend); // Debug log

  // Convert database date objects to strings for comparison
  const trendMap = {};
  trend.forEach((item) => {
    const dateStr =
      item.date instanceof Date
        ? item.date.toISOString().split("T")[0]
        : item.date;
    trendMap[dateStr] = {
      order_count: parseInt(item.order_count),
      revenue: parseFloat(item.revenue),
    };
  });

  console.log("Processed trend map:", trendMap); // Debug log

  // Fill missing dates with zero values
  const today = new Date();
  const trendData = [];

  for (let i = parseInt(days) - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split("T")[0];

    const existingData = trendMap[dateStr];
    trendData.push({
      date: dateStr,
      order_count: existingData ? existingData.order_count : 0,
      revenue: existingData ? existingData.revenue : 0,
    });
  }

  console.log("Final trend data sent to frontend:", trendData); // Debug log

  res.status(200).json({
    status: "success",
    data: {
      trend: trendData,
    },
  });
});

// Get popular services data (admin only)
const getPopularServices = catchAsync(async (req, res, next) => {
  const { limit = 10 } = req.query;
  const services = await Service.getPopularServices(parseInt(limit));

  res.status(200).json({
    status: "success",
    data: {
      popular_services: services,
    },
  });
});

// Get recent transactions (admin only)
const getTransactions = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 10 } = req.query;

  const result = await Order.findAll({
    page: parseInt(page),
    limit: parseInt(limit),
    payment_status: "paid", // Only paid transactions
  });

  const transactions = result.orders.map((order) => ({
    id: order.id,
    order_number: order.order_number,
    customer_name: order.customer_name,
    service_name: order.service_name,
    total_amount: order.total_price,
    created_at: order.created_at,
    status: order.status,
  }));

  res.status(200).json({
    status: "success",
    data: {
      transactions,
      pagination: {
        total: result.total,
        page: result.page,
        totalPages: result.totalPages,
        limit: parseInt(limit),
      },
    },
  });
});

// Get revenue report by date range (admin only)
const getRevenueReport = catchAsync(async (req, res, next) => {
  const { start_date, end_date, group_by = "day" } = req.query;

  if (!start_date || !end_date) {
    return res.status(400).json({
      status: "fail",
      message: "start_date and end_date are required",
    });
  }

  const database = require("../config/database");
  const pool = database.getPool();

  if (!pool) {
    return res.status(500).json({
      status: "error",
      message: "Database connection not available",
    });
  }

  let dateFormat;
  switch (group_by) {
    case "month":
      dateFormat = "%Y-%m";
      break;
    case "week":
      dateFormat = "%Y-%u";
      break;
    default:
      dateFormat = "%Y-%m-%d";
  }
  const [revenue] = await pool.execute(
    `
    SELECT 
      DATE_FORMAT(created_at, ?) as period,
      COUNT(*) as order_count,
      SUM(CASE WHEN payment_status = 'paid' THEN (total_price + COALESCE(delivery_fee, 0)) ELSE 0 END) as revenue,
      AVG(total_price + COALESCE(delivery_fee, 0)) as avg_order_value
    FROM orders 
    WHERE DATE(created_at) BETWEEN ? AND ?
    GROUP BY DATE_FORMAT(created_at, ?)
    ORDER BY period ASC
  `,
    [dateFormat, start_date, end_date, dateFormat]
  );

  res.status(200).json({
    status: "success",
    data: {
      revenue_report: revenue.map((row) => ({
        period: row.period,
        order_count: parseInt(row.order_count),
        revenue: parseFloat(row.revenue) || 0,
        avg_order_value: parseFloat(row.avg_order_value) || 0,
      })),
    },
  });
});

// controllers/reportController.js
const getServicePerformance = catchAsync(async (req, res, next) => {
  // perbaiki path require:
  const database = require("../config/database");
  const pool = database.getPool();

  const [performance] = await pool.execute(`
    SELECT 
      s.id,
      s.name,
      s.category,
      s.price,
      COUNT(oi.id) AS total_orders,                                    -- jumlah item layanan
      SUM(CASE WHEN o.payment_status = 'paid' 
               THEN COALESCE(oi.price, s.price) ELSE 0 END) AS total_revenue,
      AVG(CASE WHEN o.status = 'completed' 
               THEN DATEDIFF(o.completion_date, o.created_at) END) AS avg_completion_days
    FROM services s
    LEFT JOIN order_items oi ON oi.service_id = s.id                    -- << ganti ke order_items
    LEFT JOIN orders o       ON o.id = oi.order_id
    -- (opsional) filter periode/status di sini
    GROUP BY s.id, s.name, s.category, s.price
    ORDER BY total_orders DESC, total_revenue DESC
  `);

  res.status(200).json({
    status: "success",
    data: {
      service_performance: performance.map((row) => ({
        id: row.id,
        name: row.name,
        category: row.category,
        price: parseFloat(row.price),
        total_orders: parseInt(row.total_orders),
        total_revenue: parseFloat(row.total_revenue) || 0,
        avg_completion_days:
          row.avg_completion_days != null
            ? parseFloat(row.avg_completion_days).toFixed(1)
            : null,
      })),
    },
  });
});

// Get customer insights (admin only)
const getCustomerInsights = catchAsync(async (req, res, next) => {
  const database = require("../config/database");
  const pool = database.getPool();

  const [topCustomers] = await pool.execute(`
  SELECT
  o.customer_name,
  o.customer_phone,
  COUNT(o.id) AS total_orders,
  SUM(CASE WHEN o.payment_status = 'paid'
      THEN (o.total_price + COALESCE(o.delivery_fee, 0)) ELSE 0 END) AS total_spent,
  MAX(o.pickup_date)  AS last_pickup_date,   -- tanggal yang diinginkan
  MAX(o.created_at)   AS last_created_at,    -- jam order
  AVG(o.total_price + COALESCE(o.delivery_fee, 0)) AS avg_order_value,
  MAX(o.customer_email) AS customer_email
FROM orders o
GROUP BY o.customer_name, o.customer_phone
HAVING total_orders > 0
ORDER BY total_orders DESC, last_created_at DESC
LIMIT 10;
`);

  res.status(200).json({
    status: "success",
    data: {
      top_customers: topCustomers.map((row) => ({
        name: row.customer_name,
        email: row.customer_email,
        phone: row.customer_phone,
        total_orders: parseInt(row.total_orders),
        total_spent: parseFloat(row.total_spent) || 0,
        last_pickup_date: row.last_pickup_date,
        last_created_at: row.last_created_at,
        // opsional kompat: last_order_date: row.last_created_at
        avg_order_value: parseFloat(row.avg_order_value) || 0,
      })),
    },
  });
});

module.exports = {
  getSummary,
  getTrend,
  getPopularServices,
  getTransactions,
  getRevenueReport,
  getServicePerformance,
  getCustomerInsights,
};
