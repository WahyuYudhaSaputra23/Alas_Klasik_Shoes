import React, { useState, useEffect } from "react";
import apiClient from "../utils/apiClient.js";
import { useAuth } from "../utils/authContext.js";

const UserTable = () => {
  const { isAuthenticated } = useAuth();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isAuthenticated) {
      fetchTopCustomers();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    const onOrdersChanged = () => fetchTopCustomers();
    window.addEventListener("orders:changed", onOrdersChanged);
    return () => window.removeEventListener("orders:changed", onOrdersChanged);
  }, []);

  // parse "dd/mm/yyyy" -> Date lokal 00:00
  const parseDMYtoDate = (dmy) => {
    const m = String(dmy).match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!m) return null;
    const dd = +m[1],
      mm = +m[2],
      yy = +m[3];
    return new Date(yy, mm - 1, dd, 0, 0, 0);
  };

  const dateOnlyWIB = (input) => {
    if (!input) return "-";

    // "YYYY-MM-DD" -> 00:00 WIB
    if (typeof input === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input)) {
      const [y, m, d] = input.split("-").map(Number);
      return new Date(y, m - 1, d, 0, 0, 0).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        timeZone: "Asia/Jakarta",
      });
    }

    // "dd/mm/yyyy" -> parse manual (hindari ambigu mm/dd)
    if (typeof input === "string" && /^\d{2}\/\d{2}\/\d{4}$/.test(input)) {
      const dt = parseDMYtoDate(input);
      return dt
        ? dt.toLocaleDateString("id-ID", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            timeZone: "Asia/Jakarta",
          })
        : "-";
    }

    // ISO / Date -> WIB
    const d = input instanceof Date ? input : new Date(input);
    if (Number.isNaN(d.getTime())) return "-";
    return d.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: "Asia/Jakarta",
    });
  };

  const timeHHmmWIB = (input) => {
    if (!input) return "--:--";

    // tanggal saja -> 00:00
    if (typeof input === "string") {
      if (/^\d{4}-\d{2}-\d{2}$/.test(input)) return "00:00";
      if (/^\d{2}\/\d{2}\/\d{4}$/.test(input)) return "00:00";
    }

    const d = input instanceof Date ? input : new Date(input);
    if (Number.isNaN(d.getTime())) return "--:--";
    return new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Jakarta",
    })
      .format(d)
      .replace(".", ":");
  };

  // Gabungkan tanggal (WIB) + jam (WIB) → Date (buat sorting)
  const combineWIB = (dateSrc, timeSrc) => {
    // Ambil Y-M-D dari dateSrc (WIB)
    const toParts = (src) => {
      const d = src instanceof Date ? src : new Date(src);
      if (Number.isNaN(d.getTime())) return null;
      const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Jakarta",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
        .formatToParts(d)
        .reduce((acc, p) => ((acc[p.type] = p.value), acc), {});
      return {
        y: Number(parts.year),
        m: Number(parts.month),
        d: Number(parts.day),
        hh: Number(parts.hour),
        mm: Number(parts.minute),
      };
    };

    // Parsir tanggal (boleh "YYYY-MM-DD")
    // Parsir tanggal ("YYYY-MM-DD" / "dd/mm/yyyy" / Date/ISO)
    let y, m, d;
    if (typeof dateSrc === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateSrc)) {
      [y, m, d] = dateSrc.split("-").map(Number);
    } else if (
      typeof dateSrc === "string" &&
      /^\d{2}\/\d{2}\/\d{4}$/.test(dateSrc)
    ) {
      const dt = parseDMYtoDate(dateSrc);
      if (dt) {
        y = dt.getFullYear();
        m = dt.getMonth() + 1;
        d = dt.getDate();
      }
    } else {
      const p = toParts(dateSrc) || { y: 1970, m: 1, d: 1 };
      ({ y, m, d } = p);
    }

    // Parsir jam (fallback 00:00)
    let hh = 0,
      mm = 0;
    if (typeof timeSrc === "string") {
      const m2 = timeSrc.match(/(\d{1,2}):(\d{2})/);
      if (m2) {
        hh = Number(m2[1]);
        mm = Number(m2[2]);
      } else {
        const p = toParts(timeSrc);
        if (p) {
          hh = p.hh;
          mm = p.mm;
        }
      }
    } else {
      const p = toParts(timeSrc);
      if (p) {
        hh = p.hh;
        mm = p.mm;
      }
    }

    return new Date(y, m - 1, d, hh, mm, 0);
  };

  const fetchTopCustomers = async () => {
    try {
      setLoading(true);
      setError(null);

      // Get customer insights data
      const response = await apiClient.getCustomerInsights({
        params: { _: Date.now() },
      });

      if (response.status === "success" && response.data) {
        const customersData = response.data.top_customers || [];

        // Group customers by name and phone combination
        const customerMap = new Map();

        customersData.forEach((customer) => {
          const name = (customer.name || customer.customer_name || "Pelanggan")
            .trim()
            .toLowerCase();
          const phone = (
            customer.phone ||
            customer.customer_phone ||
            "-"
          ).trim();
          const normalizedPhone = phone
            .replace(/\D/g, "") // buang non-digit
            .replace(/^0/, "62"); // 0812xxxx -> 62812xxxx
          const key = `${name}_${normalizedPhone}`;

          const rawOrders = customer.total_orders ?? customer.order_count;
          let orders = parseInt(rawOrders, 10);
          if (Number.isNaN(orders)) orders = 1;

          const totalSpent = parseFloat(
            customer.total_spent || customer.total_amount || 0
          );
          // Ambil tanggal dari pickup_date lebih dulu, jam dari created_at (fallback aman)
          // 1) tanggal untuk tampilan (prioritas pickup)
          const dateForDisplay =
            customer.last_pickup_date ||
            customer.pickup_date ||
            customer.last_order_date;

          // 2) jam untuk tampilan (prioritas created_at)
          const timeForDisplay =
            customer.last_created_at ||
            customer.created_at ||
            customer.last_order_date;

          // 3) string siap tampil (WIB) — pastikan kamu sudah punya helper ini
          const lastOrderDisplay = dateForDisplay
            ? `${dateOnlyWIB(dateForDisplay)} - ${timeHHmmWIB(timeForDisplay)}`
            : "-";

          // 4) tanggal gabungan untuk sorting (pakai waktu created_at)
          const lastOrderDate =
            dateForDisplay || timeForDisplay
              ? combineWIB(
                  dateForDisplay || timeForDisplay,
                  timeForDisplay || dateForDisplay
                )
              : new Date(0);

          if (customerMap.has(key)) {
            // Merge with existing entry
            const existing = customerMap.get(key);
            existing.orders += orders;
            existing.totalSpent += totalSpent;
            if (lastOrderDate > existing.lastOrderDate) {
              existing.lastOrderDate = lastOrderDate;
              existing.lastOrder = lastOrderDisplay; // ← pakai tanggal pickup + jam created (WIB)
            }
          } else {
            // Create new entry
            customerMap.set(key, {
              id: customer.id || customer.customer_id || key,
              uniqueKey: key,
              name: (
                customer.name ||
                customer.customer_name ||
                "Pelanggan"
              ).trim(),
              phone: phone,
              orders: orders,
              totalSpent: totalSpent,
              lastOrder: lastOrderDisplay, // ← tanggal dari last_pickup_date, jam dari last_created_at (WIB)
              lastOrderDate: lastOrderDate,
            });
          }
        });

        // Convert map to array and format for display
        const formattedCustomers = Array.from(customerMap.values())
          .map((customer) => ({
            ...customer,
            total: formatCurrency(customer.totalSpent),
          }))

          // Sort by order count (desc), then by last order date (newest first)
          .sort((a, b) => {
            if (b.orders !== a.orders) {
              return b.orders - a.orders;
            }
            return b.lastOrderDate - a.lastOrderDate;
          })
          .slice(0, 5);

        setCustomers(formattedCustomers);
      } else {
        throw new Error(response.message || "Failed to fetch customer data");
      }
    } catch (error) {
      console.error("Failed to fetch top customers:", error);
      setError(error.message);

      // Fallback to dummy data on error
      setCustomers([
        {
          id: 1,
          uniqueKey: "yani_092145457878",
          name: "Yani",
          orders: 3,
          phone: "092145457878",
          lastOrder: "23/10/2023 - 10:00",
          lastOrderDate: new Date("2023-10-23T10:00:00"),
          total: "Rp 1.500.000",
        },
        {
          id: 2,
          uniqueKey: "michael jordan_6281234567890",
          name: "Michael Jordan",
          orders: 4,
          phone: "+62 812 3456 7890",
          lastOrder: "22/10/2023 - 14:30",
          lastOrderDate: new Date("2023-10-22T14:30:00"),
          total: "Rp 1.200.000",
        },
        {
          id: 3,
          uniqueKey: "serena williams_6281345678901",
          name: "Serena Williams",
          orders: 3,
          phone: "+62 813 4567 8901",
          lastOrder: "21/10/2023 - 09:15",
          lastOrderDate: new Date("2023-10-21T09:15:00"),
          total: "Rp 900.000",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  if (loading) {
    return React.createElement(
      "div",
      {
        className: "bg-white rounded-xl shadow-lg p-6",
      },
      [
        React.createElement(
          "h3",
          {
            key: "title",
            className: "text-lg font-semibold text-gray-900 mb-4",
          },
          "Pelanggan Teratas"
        ),
        React.createElement(
          "div",
          {
            key: "loading",
            className: "h-64 flex items-center justify-center",
          },
          [
            React.createElement("div", {
              key: "spinner",
              className:
                "animate-spin rounded-full h-8 w-8 border-b-2 border-primary",
            }),
          ]
        ),
      ]
    );
  }

  if (error && customers.length === 0) {
    return React.createElement(
      "div",
      {
        className: "bg-white rounded-xl shadow-lg p-6",
      },
      [
        React.createElement(
          "h3",
          {
            key: "title",
            className: "text-lg font-semibold text-gray-900 mb-4",
          },
          "Pelanggan Teratas"
        ),
        React.createElement(
          "div",
          {
            key: "error",
            className: "h-64 flex items-center justify-center text-red-500",
          },
          [
            React.createElement(
              "div",
              {
                key: "error-content",
                className: "text-center",
              },
              [
                React.createElement(
                  "p",
                  {
                    key: "error-text",
                    className: "mb-2",
                  },
                  "Gagal memuat data pelanggan"
                ),
                React.createElement(
                  "button",
                  {
                    key: "retry-btn",
                    className: "text-primary hover:text-primary-dark underline",
                    onClick: fetchTopCustomers,
                  },
                  "Coba Lagi"
                ),
              ]
            ),
          ]
        ),
      ]
    );
  }

  return React.createElement(
    "div",
    {
      className: "bg-white rounded-xl shadow-lg p-6",
    },
    [
      React.createElement(
        "div",
        { key: "header", className: "flex items-center justify-between mb-4" },
        [
          React.createElement(
            "h3",
            { key: "title", className: "text-lg font-semibold text-gray-900" },
            "Pelanggan Teratas"
          ),
          React.createElement(
            "div",
            { key: "actions", className: "flex items-center gap-3" },
            [
              React.createElement(
                "button",
                {
                  key: "refresh",
                  onClick: fetchTopCustomers,
                  className:
                    "text-xs text-black-600 bg-blue-100 px-2 py-1 rounded",
                },
                "Refresh"
              ),
              error &&
                React.createElement(
                  "span",
                  {
                    key: "error-badge",
                    className:
                      "text-xs text-yellow-600 bg-yellow-100 px-2 py-1 rounded",
                  },
                  "Data cadangan"
                ),
            ]
          ),
        ]
      ),

      React.createElement(
        "div",
        {
          key: "table-container",
          className: "overflow-x-auto",
        },
        [
          React.createElement(
            "table",
            {
              key: "table",
              className: "min-w-full table-auto",
            },
            [
              React.createElement(
                "thead",
                {
                  key: "thead",
                },
                [
                  React.createElement(
                    "tr",
                    {
                      key: "header-row",
                      className: "border-b border-gray-200",
                    },
                    [
                      React.createElement(
                        "th",
                        {
                          key: "name-header",
                          className:
                            "text-left py-3 px-4 font-semibold text-gray-700",
                        },
                        "Nama Lengkap"
                      ),
                      React.createElement(
                        "th",
                        {
                          key: "orders-header",
                          className:
                            "text-left py-3 px-4 font-semibold text-gray-700",
                        },
                        "Jumlah Pesanan"
                      ),
                      React.createElement(
                        "th",
                        {
                          key: "phone-header",
                          className:
                            "text-left py-3 px-4 font-semibold text-gray-700",
                        },
                        "Nomor Telepon"
                      ),
                      React.createElement(
                        "th",
                        {
                          key: "lastorder-header",
                          className:
                            "text-left py-3 px-4 font-semibold text-gray-700",
                        },
                        "Pesanan Terakhir"
                      ),
                      React.createElement(
                        "th",
                        {
                          key: "total-header",
                          className:
                            "text-left py-3 px-4 font-semibold text-gray-700",
                        },
                        "Total Pembelian"
                      ),
                    ]
                  ),
                ]
              ),
              React.createElement(
                "tbody",
                {
                  key: "tbody",
                },
                customers.map((customer, index) =>
                  React.createElement(
                    "tr",
                    {
                      key:
                        customer.uniqueKey ||
                        customer.id ||
                        `customer-${index}`,
                      className:
                        "border-b border-gray-100 hover:bg-gray-50 transition-colors",
                    },
                    [
                      React.createElement(
                        "td",
                        {
                          key: "name",
                          className: "py-3 px-4 text-gray-900 font-medium",
                        },
                        customer.name
                      ),
                      React.createElement(
                        "td",
                        {
                          key: "orders",
                          className: "py-3 px-4 text-gray-600",
                        },
                        [
                          React.createElement(
                            "span",
                            {
                              key: "badge",
                              className:
                                "bg-primary-light text-primary px-2 py-1 rounded-full text-sm font-medium",
                            },
                            customer.orders
                          ),
                        ]
                      ),
                      React.createElement(
                        "td",
                        {
                          key: "phone",
                          className: "py-3 px-4 text-gray-600",
                        },
                        customer.phone
                      ),
                      React.createElement(
                        "td",
                        {
                          key: "lastorder",
                          className: "py-3 px-4 text-gray-600",
                        },
                        customer.lastOrder
                      ),
                      React.createElement(
                        "td",
                        {
                          key: "total",
                          className: "py-3 px-4 text-gray-900 font-semibold",
                        },
                        customer.total
                      ),
                    ]
                  )
                )
              ),
            ]
          ),
        ]
      ),
    ]
  );
};

export default UserTable;
