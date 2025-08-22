import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Loader2, Printer, Download, Send, ArrowLeft } from "lucide-react";
import apiClient from "../utils/apiClient.js";
import { useAuth } from "../utils/authContext.js";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

const Print = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  // API State
  const [orderDetail, setOrderDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Load order detail on component mount
  useEffect(() => {
    if (isAuthenticated && orderId) {
      fetchOrderDetail();
    }
  }, [isAuthenticated, orderId]);

  const fetchOrderDetail = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiClient.getOrderById(orderId);

      if (
        response.status === "success" &&
        response.data &&
        response.data.order
      ) {
        setOrderDetail(response.data.order);
      } else {
        throw new Error("Order not found");
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  // Helper functions
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(amount || 0);
  };

  // === DT: Helper tanggal/waktu (WIB, satu-satunya di file ini) ===
  const DT = (() => {
    const dateOnly = (input) => {
      if (!input) return "-";
      if (typeof input === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input)) {
        const [y, m, d] = input.split("-").map(Number);
        return new Date(y, m - 1, d, 0, 0, 0).toLocaleDateString("id-ID", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          timeZone: "Asia/Jakarta",
        });
      }
      const d = input instanceof Date ? input : new Date(input);
      if (Number.isNaN(d.getTime())) return "-";
      return d.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        timeZone: "Asia/Jakarta",
      });
    };

    // Ambil HH:mm “mentah” (WIB)
    const timeHHmmWIB = (input) => {
      if (!input) return "--:--";
      if (typeof input === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input))
        return "00:00";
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

    // Hitung tanggal SELESAI (tanggal saja) — basis: pickup_date kalau ada, fallback created_at
    const estimatedDateOnly = (row) => {
      const base = row?.pickup_date || row?.created_at;
      if (!base) return "-";
      const baseDate =
        typeof base === "string" && /^\d{4}-\d{2}-\d{2}$/.test(base)
          ? parseLocalYMD(base)
          : new Date(base);
      if (!baseDate || Number.isNaN(baseDate.getTime())) return "-";

      // Durasi terpanjang (hari). Support angka menit/jam/hari sederhana.
      const toDays = (val, unit) => {
        if (val == null) return 0;
        if (typeof val === "string") {
          const v = val.trim().toLowerCase();
          const m = v.match(
            /^(\d+(?:[.,]\d+)?)(?:\s*)(d|h|m|hari|jam|menit|day|days|hour|hours|minute|minutes|min)?$/
          );
          if (m) {
            const num = parseFloat(m[1].replace(",", "."));
            const u = (m[2] || unit || "").toLowerCase();
            if (u.startsWith("m")) return Math.ceil(num / 1440) || 1; // menit→hari
            if (u.startsWith("h") || u === "jam")
              return Math.ceil(num / 24) || 1; // jam→hari
            return Math.ceil(num) || 1; // hari
          }
          const num2 = parseFloat(v.replace(",", "."));
          if (!isNaN(num2))
            return num2 <= 24 ? Math.ceil(num2 / 24) : Math.ceil(num2);
          return 0;
        }
        const n = Number(val);
        if (!isFinite(n)) return 0;
        if (n > 1000) return Math.ceil(n / 1440);
        if (n > 24) return Math.ceil(n / 24);
        return Math.ceil(n);
      };

      let days = 0;
      if (Array.isArray(row?.items) && row.items.length) {
        const list = row.items.map((it) =>
          toDays(it?.service_duration, it?.service_duration_unit)
        );
        const valid = list.filter((d) => Number.isFinite(d) && d > 0);
        days = valid.length ? Math.max(...valid) : 0;
      } else {
        days = toDays(row?.service_duration, row?.service_duration_unit);
      }
      if (!days || !Number.isFinite(days)) days = 3;

      const done = new Date(baseDate);
      done.setDate(done.getDate() + days);
      return dateOnly(done);
    };

    const timeHHmmRaw = timeHHmmWIB;
    return { dateOnly, timeHHmmWIB, estimatedDateOnly, timeHHmmRaw };
  })();

  const formatDate = (input) =>
    `${DT.dateOnly(input)} - ${DT.timeHHmmWIB(input)}`;

  const calculateEstimatedCompletion = (order) => {
    if (!order) return "-";

    const orderDate = new Date(orderDetail.created_at);
    let estimatedDays = 0;

    // Calculate estimation based on items
    if (orderDetail.items && orderDetail.items.length > 0) {
      if (orderDetail.items.length === 1) {
        // Single item: use service duration
        const serviceDuration = orderDetail.items[0].service_duration || 0;
        // If service_duration is in minutes, convert to days, otherwise assume it's already in days
        if (serviceDuration > 100) {
          // Assume minutes, convert to days
          estimatedDays = Math.ceil(serviceDuration / 1440) || 1;
        } else {
          // Assume already in days
          estimatedDays = serviceDuration || 3;
        }
      } else {
        // Multiple items: find the service with longest duration (in days)
        const durations = orderDetail.items.map((item) => {
          const duration = item.service_duration || 0;
          // Convert to days if in minutes, otherwise use as is
          if (duration > 100) {
            return Math.ceil(duration / 1440) || 1; // Convert minutes to days
          } else {
            return duration || 3; // Already in days
          }
        });

        // Get the maximum duration in days
        estimatedDays = Math.max(...durations);
      }
    } else {
      // Fallback to single service duration (backward compatibility)
      estimatedDays = orderDetail.service_duration || 3; // Assume this is already in days
    }

    if (estimatedDays === 0) estimatedDays = 3; // Default 3 days minimum

    // Add estimated days to order date
    const estimatedDate = new Date(orderDate);
    estimatedDate.setDate(orderDate.getDate() + estimatedDays);

    const dateStr = estimatedDate.toLocaleDateString("id-ID", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
    const timeStr = estimatedDate.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });

    return `${DT.estimatedDateOnly(order)}  - ${DT.timeHHmmWIB(
      order.created_at || order.pickup_date
    )}`;
  };

  const handleBack = () => {
    navigate("/pesanan");
  };

  const handlePrint = () => {
    window.print();
  };
  const handleDownload = async () => {
    try {
      // Get the invoice content element, but exclude the action buttons
      const invoiceElement =
        document.querySelector('[key="invoice-content"]') ||
        document.querySelector(".max-w-4xl");

      if (!invoiceElement) {
        alert("Tidak dapat menemukan konten invoice untuk diunduh");
        return;
      }

      // Temporarily hide the action buttons during PDF generation
      const actionButtons = invoiceElement.querySelector(
        '[key="action-buttons-bottom"]'
      );
      let originalDisplay = "";

      if (actionButtons) {
        originalDisplay = actionButtons.style.display;
        actionButtons.style.display = "none";
      }

      // Create canvas from the invoice element (without buttons)
      const canvas = await html2canvas(invoiceElement, {
        scale: 2, // Higher quality
        useCORS: true,
        backgroundColor: "#ffffff",
        width: invoiceElement.scrollWidth,
        height: invoiceElement.scrollHeight,
        scrollX: 0,
        scrollY: 0,
        ignoreElements: (element) => {
          // Additional check to ignore print:hidden elements
          return (
            element.classList.contains("print:hidden") ||
            element.getAttribute("key") === "action-buttons-bottom"
          );
        },
      });

      // Restore the action buttons visibility
      if (actionButtons) {
        actionButtons.style.display = originalDisplay;
      }

      // Calculate PDF dimensions
      const imgWidth = 210; // A4 width in mm
      const pageHeight = 295; // A4 height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;

      // Create PDF
      const pdf = new jsPDF("p", "mm", "a4");
      let position = 0;

      // Add the image to PDF
      pdf.addImage(
        canvas.toDataURL("image/png"),
        "PNG",
        0,
        position,
        imgWidth,
        imgHeight
      );
      heightLeft -= pageHeight;

      // Add new pages if content is longer than one page
      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(
          canvas.toDataURL("image/png"),
          "PNG",
          0,
          position,
          imgWidth,
          imgHeight
        );
        heightLeft -= pageHeight;
      }

      // Generate filename with order ID and current date
      const filename = `Invoice_${orderDetail.id}_${
        new Date().toISOString().split("T")[0]
      }.pdf`;

      // Save the PDF
      pdf.save(filename);
    } catch (error) {
      console.error("Error generating PDF:", error);
      alert("Gagal mengunduh PDF. Silakan coba lagi.");
    }
  };
  const handleSend = () => {
    if (!orderDetail?.customer_phone) {
      alert("Nomor telepon pelanggan tidak tersedia");
      return;
    }

    // Convert phone number from 08xx format to 62xx format
    let phoneNumber = orderDetail.customer_phone;

    // Remove any non-digit characters
    phoneNumber = phoneNumber.replace(/\D/g, "");

    // Convert 08xx to 62xx format
    if (phoneNumber.startsWith("08")) {
      phoneNumber = "62" + phoneNumber.substring(1);
    } else if (phoneNumber.startsWith("8")) {
      phoneNumber = "62" + phoneNumber;
    } else if (!phoneNumber.startsWith("62")) {
      // If it doesn't start with 62, assume it's Indonesian and add 62
      phoneNumber = "62" + phoneNumber;
    }

    // Get payment status in Indonesian
    const getPaymentStatusIndonesian = (status) => {
      switch (status) {
        case "paid":
          return "Lunas";
        case "pending_verification":
          return "Menunggu Verifikasi";
        case "unpaid":
          return "Belum Dibayar";
        default:
          return "Belum Dibayar";
      }
    };

    // Get payment method in Indonesian
    const getPaymentMethodIndonesian = (method) => {
      switch (method) {
        case "cash":
          return "cash";
        case "transfer":
          return "transfer";
        case "qris":
          return "QRIS";
        case "ewallet":
          return "e-wallet";
        default:
          return "cash";
      }
    }; // Calculate estimated completion
    const estimatedCompletion = calculateEstimatedCompletion(orderDetail);

    // Format the professional invoice message
    const message = `*ALAS KLASIK SHOES CLEAN*
Jl Ki Ageng Pemanahan, Kel. Tamanan, Kec. Banguntapan, Kab. Bantul, DI Yogyakarta
No. HP 0882 3250 5663

===============================
Tanggal : ${DT.dateOnly(
      orderDetail.pickup_date || orderDetail.created_at
    )} - ${DT.timeHHmmWIB(orderDetail.created_at || orderDetail.pickup_date)}
No Nota : ${orderDetail.order_number}
Kasir : Admin
Nama : ${orderDetail.customer_name}
===============================

*${orderDetail.service_name}*
1 x ${formatCurrency(
      orderDetail.total_price - (orderDetail.delivery_fee || 0)
    )} = ${formatCurrency(
      orderDetail.total_price - (orderDetail.delivery_fee || 0)
    )}
${orderDetail.special_notes ? `(${orderDetail.special_notes})` : ""}

===============================

Tipe Laundry : Laundry Satuan
Tipe Layanan : Item Satuan
Jenis Pewangi : ${orderDetail.perfume_type || "Vanilla"}

Subtotal = ${formatCurrency(
      orderDetail.total_price - (orderDetail.delivery_fee || 0)
    )}
${
  orderDetail.delivery_fee
    ? `Ongkos Kirim = ${formatCurrency(orderDetail.delivery_fee)}`
    : "Diskon = Rp. 0,-"
}
Bayar = ${formatCurrency(orderDetail.total_price)}
Dibayar = ${
      orderDetail.payment_status === "paid"
        ? formatCurrency(orderDetail.total_price)
        : "Rp. 0,-"
    }
Kembalian = Rp. 0,-
===============================

Perkiraan Selesai :
${estimatedCompletion}
===============================

Status : ${getPaymentStatusIndonesian(
      orderDetail.payment_status
    )} (${getPaymentMethodIndonesian(orderDetail.payment_method)})
${
  orderDetail.payment_status === "paid"
    ? `Dilunasi : ${formatDate(
        orderDetail.updated_at || orderDetail.created_at
      )}`
    : "Dilunasi : -"
}
Diambil : -

Ketentuan :
-Sampaikan jika ada sepatu yang perlu perlakuan khusus
-Pengambilan sepatu wajib dengan nota/tunjukan chat WA ke petugas  
-Sepatu yang tidak diambil dalam waktu 1 bulan, segala kerusakan bukan tanggung jawab kami
-Pengaduan max 1x24 jam setelah pengembalian
Terimakasih atas kunjungan anda.

===============================

Klik link dibawah ini untuk melihat nota digital
${window.location.origin}/pesanan/${orderDetail.id}/print`;

    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(
      message
    )}`;
    window.open(whatsappUrl, "_blank");
  };
  // Loading state
  if (loading) {
    return React.createElement(
      "div",
      {
        className: "flex justify-center items-center min-h-screen",
      },
      [
        React.createElement(Loader2, {
          key: "loader",
          className: "animate-spin mr-2",
          size: 24,
        }),
        React.createElement(
          "span",
          {
            key: "loading-text",
          },
          "Memuat data pesanan..."
        ),
      ]
    );
  }

  // Error state
  if (error) {
    return React.createElement(
      "div",
      {
        className:
          "flex flex-col items-center justify-center min-h-screen text-center",
      },
      [
        React.createElement(
          "div",
          {
            key: "error-icon",
            className: "text-red-500 text-6xl mb-4",
          },
          "⚠️"
        ),
        React.createElement(
          "h3",
          {
            key: "error-title",
            className: "text-xl font-semibold text-gray-800 mb-2",
          },
          "Gagal memuat data pesanan"
        ),
        React.createElement(
          "p",
          {
            key: "error-message",
            className: "text-gray-600 mb-4",
          },
          error
        ),
        React.createElement(
          "button",
          {
            key: "retry-button",
            onClick: fetchOrderDetail,
            className:
              "bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition-colors mr-2",
          },
          "Coba Lagi"
        ),
        React.createElement(
          "button",
          {
            key: "back-button",
            onClick: handleBack,
            className:
              "bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600 transition-colors",
          },
          "Kembali"
        ),
      ]
    );
  }

  if (!orderDetail) {
    return React.createElement(
      "div",
      {
        className: "p-6 text-center",
      },
      "Pesanan tidak ditemukan"
    );
  }
  return React.createElement(
    "div",
    {
      className: "min-h-screen bg-white",
    },
    [
      // CSS Print Styles
      React.createElement(
        "style",
        {
          key: "print-styles",
        },
        `
      @media print {
        body {
          margin: 0;
          padding: 0;
          background: white !important;
        }
        
        .print\\:hidden {
          display: none !important;
        }
        
        @page {
          margin: 0.5in;
          size: A4;
        }
        
        /* Ensure clean print layout */
        * {
          -webkit-print-color-adjust: exact !important;
          color-adjust: exact !important;
        }
        
        /* Hide scrollbars */
        ::-webkit-scrollbar {
          display: none;
        }
      }
    `
      ),

      // Container Utama
      React.createElement(
        "div",
        {
          key: "invoice-content",
          className: "max-w-4xl mx-auto p-8",
        },
        [
          // Header Faktur
          React.createElement(
            "div",
            {
              key: "invoice-header",
              className: "flex justify-between items-start mb-8",
            },
            [
              // Logo Kiri
              React.createElement(
                "div",
                {
                  key: "company-logo",
                },
                [
                  React.createElement(
                    "h1",
                    {
                      key: "company-name",
                      className: "text-2xl font-bold text-black",
                    },
                    "Alas Klasik Shoes Clean"
                  ),
                ]
              ),

              // Detail Kontak & Faktur Kanan
              React.createElement(
                "div",
                {
                  key: "invoice-details",
                  className: "text-right text-sm text-gray-700",
                },
                [
                  React.createElement(
                    "p",
                    {
                      key: "address",
                    },
                    "123 Clean St, Laundryville"
                  ),
                  React.createElement(
                    "p",
                    {
                      key: "phone",
                    },
                    "+62 812 3456 789"
                  ),
                  React.createElement(
                    "p",
                    {
                      key: "email",
                    },
                    "alasklasik@gmail.com"
                  ),
                  React.createElement(
                    "p",
                    {
                      key: "invoice-number",
                      className: "mt-2 font-semibold",
                    },
                    `Invoice No: INV-${orderDetail.id}`
                  ),
                  React.createElement(
                    "p",
                    {
                      key: "invoice-date",
                      className: "font-semibold",
                    },
                    `Date: ${DT.dateOnly(
                      orderDetail.pickup_date || orderDetail.created_at
                    )} - ${DT.timeHHmmWIB(
                      orderDetail.created_at || orderDetail.pickup_date
                    )}`
                  ),
                ]
              ),
            ]
          ),

          // Judul Dokumen
          React.createElement(
            "div",
            {
              key: "document-title",
              className: "text-left mb-8",
            },
            [
              React.createElement(
                "h2",
                {
                  key: "title",
                  className: "text-3xl font-bold text-gray-900",
                },
                "Tagihan Pesanan"
              ),
            ]
          ),

          // Informasi Pelanggan
          React.createElement(
            "div",
            {
              key: "customer-info",
              className: "mb-8",
            },
            [
              React.createElement(
                "h3",
                {
                  key: "customer-title",
                  className: "text-lg font-bold text-gray-900 mb-4",
                },
                "Informasi Pelanggan"
              ),
              React.createElement(
                "div",
                {
                  key: "customer-details",
                  className: "space-y-2 text-gray-700",
                },
                [
                  React.createElement(
                    "p",
                    {
                      key: "customer-name",
                    },
                    [
                      React.createElement(
                        "span",
                        {
                          key: "name-label",
                          className: "font-semibold",
                        },
                        "Nama: "
                      ),
                      orderDetail.customer_name || "-",
                    ]
                  ),
                  React.createElement(
                    "p",
                    {
                      key: "customer-phone",
                    },
                    [
                      React.createElement(
                        "span",
                        {
                          key: "phone-label",
                          className: "font-semibold",
                        },
                        "Nomor Telepon: "
                      ),
                      orderDetail.customer_phone || "-",
                    ]
                  ),
                  React.createElement(
                    "p",
                    {
                      key: "customer-address",
                    },
                    [
                      React.createElement(
                        "span",
                        {
                          key: "address-label",
                          className: "font-semibold",
                        },
                        "Alamat: "
                      ),
                      orderDetail.customer_address || "-",
                    ]
                  ),
                ]
              ),
            ]
          ),

          // Detail Pesanan
          React.createElement(
            "div",
            {
              key: "order-details",
              className: "mb-8",
            },
            [
              React.createElement(
                "h3",
                {
                  key: "order-title",
                  className: "text-lg font-bold text-gray-900 mb-4",
                },
                "Detail Pesanan"
              ),
              React.createElement(
                "div",
                {
                  key: "order-info",
                  className: "space-y-2 text-gray-700",
                },
                [
                  React.createElement(
                    "p",
                    {
                      key: "completion-time",
                    },
                    [
                      React.createElement(
                        "span",
                        {
                          key: "completion-label",
                          className: "font-semibold",
                        },
                        "Perkiraan Selesai: "
                      ),
                      orderDetail.completion_date ||
                        calculateEstimatedCompletion(orderDetail),
                    ]
                  ),
                  React.createElement(
                    "p",
                    {
                      key: "payment-timing",
                    },
                    [
                      React.createElement(
                        "span",
                        {
                          key: "timing-label",
                          className: "font-semibold",
                        },
                        "Waktu Pembayaran: "
                      ),
                      "Bayar Sebelum Sepatu Selesai",
                    ]
                  ),
                  React.createElement(
                    "p",
                    {
                      key: "payment-status",
                    },
                    [
                      React.createElement(
                        "span",
                        {
                          key: "status-label",
                          className: "font-semibold",
                        },
                        "Status Pembayaran: "
                      ),
                      orderDetail.payment_status === "paid"
                        ? "Sudah Dibayar"
                        : orderDetail.payment_status === "partial"
                        ? "Sebagian"
                        : "Belum Dibayar",
                    ]
                  ),
                  React.createElement(
                    "p",
                    {
                      key: "payment-method",
                    },
                    [
                      React.createElement(
                        "span",
                        {
                          key: "method-label",
                          className: "font-semibold",
                        },
                        "Metode Pembayaran: "
                      ),
                      orderDetail.payment_method === "cash"
                        ? "Cash"
                        : orderDetail.payment_method === "transfer"
                        ? "Transfer Bank"
                        : orderDetail.payment_method === "qris"
                        ? "QRIS"
                        : orderDetail.payment_method === "ewallet"
                        ? "E-Wallet"
                        : "-",
                    ]
                  ),
                ]
              ),
            ]
          ),

          // Tabel Item Pesanan
          React.createElement(
            "div",
            {
              key: "order-items",
              className: "mb-8",
            },
            [
              React.createElement(
                "h3",
                {
                  key: "items-title",
                  className: "text-lg font-bold text-gray-900 mb-4",
                },
                "Item Pesanan"
              ),
              React.createElement(
                "div",
                {
                  key: "table-wrapper",
                  className: "overflow-x-auto",
                },
                [
                  React.createElement(
                    "table",
                    {
                      key: "items-table",
                      className: "w-full border-collapse",
                    },
                    [
                      React.createElement(
                        "thead",
                        {
                          key: "table-head",
                        },
                        [
                          React.createElement(
                            "tr",
                            {
                              key: "header-row",
                              className: "border-b-2 border-gray-300",
                            },
                            [
                              React.createElement(
                                "th",
                                {
                                  key: "order-id-header",
                                  className:
                                    "text-left py-3 px-4 font-semibold text-gray-900",
                                },
                                "ID Pesanan"
                              ),
                              React.createElement(
                                "th",
                                {
                                  key: "service-header",
                                  className:
                                    "text-left py-3 px-4 font-semibold text-gray-900",
                                },
                                "Jenis Layanan"
                              ),
                              React.createElement(
                                "th",
                                {
                                  key: "notes-header",
                                  className:
                                    "text-left py-3 px-4 font-semibold text-gray-900",
                                },
                                "Catatan"
                              ),
                              React.createElement(
                                "th",
                                {
                                  key: "price-header",
                                  className:
                                    "text-right py-3 px-4 font-semibold text-gray-900",
                                },
                                "Harga"
                              ),
                            ]
                          ),
                        ]
                      ),
                      React.createElement(
                        "tbody",
                        {
                          key: "table-body",
                        },
                        // Check if there are multiple items
                        orderDetail.items && orderDetail.items.length > 0
                          ? [
                              // Map all items
                              ...orderDetail.items.map((item, index) =>
                                React.createElement(
                                  "tr",
                                  {
                                    key: `item-row-${index}`,
                                    className: "border-b border-gray-200",
                                  },
                                  [
                                    React.createElement(
                                      "td",
                                      {
                                        key: "order-id",
                                        className: "py-3 px-4 text-gray-700",
                                      },
                                      index === 0
                                        ? orderDetail.order_number ||
                                            orderDetail.id
                                        : ""
                                    ), // Only show order number on first row
                                    React.createElement(
                                      "td",
                                      {
                                        key: "service-name",
                                        className: "py-3 px-4 text-gray-700",
                                      },
                                      item.service_name || "-"
                                    ),
                                    React.createElement(
                                      "td",
                                      {
                                        key: "order-notes",
                                        className: "py-3 px-4 text-gray-700",
                                      },
                                      item.special_notes || "Tidak ada catatan"
                                    ),
                                    React.createElement(
                                      "td",
                                      {
                                        key: "service-price",
                                        className:
                                          "py-3 px-4 text-right text-gray-700",
                                      },
                                      formatCurrency(item.price || 0)
                                    ),
                                  ]
                                )
                              ),
                              // Add total row for multiple items
                              orderDetail.items.length > 1
                                ? React.createElement(
                                    "tr",
                                    {
                                      key: "total-row",
                                      className:
                                        "border-t-2 border-gray-300 bg-gray-50",
                                    },
                                    [
                                      React.createElement(
                                        "td",
                                        {
                                          key: "total-empty-1",
                                          className: "py-3 px-4",
                                        },
                                        ""
                                      ),
                                      React.createElement(
                                        "td",
                                        {
                                          key: "total-label",
                                          className:
                                            "py-3 px-4 font-semibold text-gray-900",
                                        },
                                        "TOTAL LAYANAN"
                                      ),
                                      React.createElement(
                                        "td",
                                        {
                                          key: "total-empty-2",
                                          className: "py-3 px-4",
                                        },
                                        ""
                                      ),
                                      React.createElement(
                                        "td",
                                        {
                                          key: "total-price",
                                          className:
                                            "py-3 px-4 text-right font-bold text-gray-900",
                                        },
                                        formatCurrency(
                                          orderDetail.items.reduce(
                                            (sum, item) =>
                                              sum + (item.price || 0),
                                            0
                                          )
                                        )
                                      ),
                                    ]
                                  )
                                : null,
                            ].filter(Boolean)
                          : // Fallback for single item without items array (backward compatibility)
                            [
                              React.createElement(
                                "tr",
                                {
                                  key: "order-row",
                                  className: "border-b border-gray-200",
                                },
                                [
                                  React.createElement(
                                    "td",
                                    {
                                      key: "order-id",
                                      className: "py-3 px-4 text-gray-700",
                                    },
                                    orderDetail.order_number || orderDetail.id
                                  ),
                                  React.createElement(
                                    "td",
                                    {
                                      key: "service-name",
                                      className: "py-3 px-4 text-gray-700",
                                    },
                                    orderDetail.service_name || "-"
                                  ),
                                  React.createElement(
                                    "td",
                                    {
                                      key: "order-notes",
                                      className: "py-3 px-4 text-gray-700",
                                    },
                                    orderDetail.special_notes ||
                                      "Tidak ada catatan"
                                  ),
                                  React.createElement(
                                    "td",
                                    {
                                      key: "service-price",
                                      className:
                                        "py-3 px-4 text-right text-gray-700",
                                    },
                                    formatCurrency(
                                      orderDetail.total_price -
                                        (orderDetail.delivery_fee || 0)
                                    )
                                  ),
                                ]
                              ),
                            ]
                      ),
                    ]
                  ),
                ]
              ),
            ]
          ),

          // Ringkasan Biaya
          React.createElement(
            "div",
            {
              key: "cost-summary",
              className: "mb-8",
            },
            [
              React.createElement(
                "h3",
                {
                  key: "summary-title",
                  className: "text-lg font-bold text-gray-900 mb-4",
                },
                "Ringkasan"
              ),
              React.createElement(
                "div",
                {
                  key: "summary-content",
                  className: "bg-gray-50 p-4 rounded-lg",
                },
                [
                  React.createElement(
                    "div",
                    {
                      key: "summary-details",
                      className: "space-y-2 text-gray-700",
                    },
                    [
                      React.createElement(
                        "div",
                        {
                          key: "item-total",
                          className: "flex justify-between",
                        },
                        [
                          React.createElement(
                            "span",
                            {
                              key: "item-label",
                            },
                            "Harga Layanan:"
                          ),
                          React.createElement(
                            "span",
                            {
                              key: "item-amount",
                            },
                            formatCurrency(
                              orderDetail.items && orderDetail.items.length > 0
                                ? orderDetail.items.reduce(
                                    (sum, item) => sum + (item.price || 0),
                                    0
                                  )
                                : orderDetail.total_price -
                                    (orderDetail.delivery_fee || 0)
                            )
                          ),
                        ]
                      ),
                      React.createElement(
                        "div",
                        {
                          key: "delivery-cost",
                          className: "flex justify-between",
                        },
                        [
                          React.createElement(
                            "span",
                            {
                              key: "delivery-label",
                            },
                            "Ongkos Kirim:"
                          ),
                          React.createElement(
                            "span",
                            {
                              key: "delivery-amount",
                            },
                            formatCurrency(orderDetail.delivery_fee || 0)
                          ),
                        ]
                      ),
                      React.createElement(
                        "div",
                        {
                          key: "total-cost",
                          className: "border-t border-gray-300 pt-2 mt-2",
                        },
                        [
                          React.createElement(
                            "div",
                            {
                              key: "total-row",
                              className: "flex justify-between items-center",
                            },
                            [
                              React.createElement(
                                "span",
                                {
                                  key: "total-label",
                                  className: "text-lg font-bold text-gray-900",
                                },
                                "Total:"
                              ),
                              React.createElement(
                                "span",
                                {
                                  key: "total-amount",
                                  className: "text-lg font-bold text-gray-900",
                                },
                                formatCurrency(
                                  (orderDetail.items &&
                                  orderDetail.items.length > 0
                                    ? orderDetail.items.reduce(
                                        (sum, item) => sum + (item.price || 0),
                                        0
                                      )
                                    : orderDetail.total_price -
                                      (orderDetail.delivery_fee || 0)) +
                                    (orderDetail.delivery_fee || 0)
                                )
                              ),
                            ]
                          ),
                        ]
                      ),
                    ]
                  ),
                ]
              ),
            ]
          ),

          // Pesan Penutup
          React.createElement(
            "div",
            {
              key: "closing-message",
              className: "text-center mb-8 space-y-2",
            },
            [
              React.createElement(
                "p",
                {
                  key: "thank-you",
                  className: "text-gray-700",
                },
                "Terima kasih telah memilih Alas Klasik Shoes Clean"
              ),
              React.createElement(
                "p",
                {
                  key: "save-invoice",
                  className: "text-gray-600",
                },
                "Silakan simpan faktur ini sebagai arsip Anda."
              ),
            ]
          ),

          // Bagian Tombol Aksi
          React.createElement(
            "div",
            {
              key: "action-buttons-bottom",
              className: "flex justify-center space-x-4 print:hidden",
            },
            [
              React.createElement(
                "button",
                {
                  key: "back-button",
                  onClick: handleBack,
                  className:
                    "bg-[#ff3b30] text-white rounded px-6 py-2 font-bold hover:bg-[#e6342a] transition-colors",
                },
                "Kembali"
              ),
              React.createElement(
                "button",
                {
                  key: "print-button",
                  onClick: handlePrint,
                  className:
                    "bg-[#ff9500] text-white rounded px-6 py-2 font-bold hover:bg-[#e6850a] transition-colors",
                },
                "Cetak"
              ),
              React.createElement(
                "button",
                {
                  key: "download-button",
                  onClick: handleDownload,
                  className:
                    "bg-[#22939e] text-white rounded px-6 py-2 font-bold hover:bg-[#1a7480] transition-colors",
                },
                "Unduh"
              ),
              React.createElement(
                "button",
                {
                  key: "send-button",
                  onClick: handleSend,
                  className:
                    "bg-[#00b32c] text-white rounded px-6 py-2 font-bold hover:bg-[#009928] transition-colors",
                },
                "Kirim"
              ),
            ]
          ),
        ]
      ),
    ]
  );
};

export default Print;
