import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, Loader2, X } from "lucide-react";
import apiClient from "../utils/apiClient.js";
import { useAuth } from "../utils/authContext.js";
import { toast, confirm as niceConfirm } from "../utils/niceAlert.js";

const DetailPesanan = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  // Auth context
  const { isAuthenticated } = useAuth();

  // API State
  const [orderDetail, setOrderDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState(null); // State untuk dropdown status
  const [statusPesanan, setStatusPesanan] = useState("pending");
  const [statusPembayaran, setStatusPembayaran] = useState("unpaid");
  const [metodePembayaran, setMetodePembayaran] = useState("cash");

  // State untuk menyimpan nilai asli dari database
  const [originalStatusPesanan, setOriginalStatusPesanan] = useState("pending");
  const [originalStatusPembayaran, setOriginalStatusPembayaran] =
    useState("unpaid");
  const [originalMetodePembayaran, setOriginalMetodePembayaran] =
    useState("cash");

  // State untuk modal bukti pembayaran
  const [showPaymentProofModal, setShowPaymentProofModal] = useState(false);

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

      // Check if orderId is a number (ID) or string (order number)
      const isNumericId = /^\d+$/.test(orderId);

      let response;
      if (isNumericId) {
        response = await apiClient.getOrderById(orderId);
      } else {
        // Assume it's an order number
        response = await apiClient.getOrderByNumber(orderId);
      }
      if (response.status === "success" && response.data) {
        const order = response.data.order || response.data;
        if (order && (order.id || order.order_number)) {
          setOrderDetail(order);
          setStatusPesanan(order.status || "pending");
          setStatusPembayaran(order.payment_status || "unpaid");
          setMetodePembayaran(order.payment_method || "cash");

          // Simpan nilai asli dari database
          setOriginalStatusPesanan(order.status || "pending");
          setOriginalStatusPembayaran(order.payment_status || "unpaid");
          setOriginalMetodePembayaran(order.payment_method || "cash");
        } else {
          throw new Error("Order data is invalid or empty");
        }
      } else {
        throw new Error(response.message || "Order not found");
      }
    } catch (error) {
      console.error("Failed to fetch order detail:", error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };
  const handleStatusUpdate = async (field, value) => {
    try {
      setUpdating(true);

      let response;
      if (field === "status") {
        response = await apiClient.updateOrderStatus(orderDetail.id, value);
        setStatusPesanan(value);
      } else if (field === "payment_status") {
        response = await apiClient.updateOrderPaymentStatus(
          orderDetail.id,
          value
        );
        setStatusPembayaran(value);
      }

      if (response.status === "success") {
        // Update local state with the response data
        setOrderDetail((prev) => ({
          ...prev,
          [field]: value,
        }));

        // Show success message
        console.log(
          `${
            field === "status" ? "Status pesanan" : "Status pembayaran"
          } berhasil diperbarui`
        );
      } else {
        throw new Error(response.message || "Failed to update order");
      }
    } catch (error) {
      console.error("Failed to update order:", error);
      toast.error("Gagal memperbarui pesanan: " + error.message);
      // Revert the state
      if (field === "status")
        setStatusPesanan(orderDetail?.status || "pending");
      if (field === "payment_status")
        setStatusPembayaran(orderDetail?.payment_status || "unpaid");
    } finally {
      setUpdating(false);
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
  const formatDate = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    const dateStr = date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
    // Manually format time to ensure colon separator
    const hours = date.getHours().toString().padStart(2, "0");
    const minutes = date.getMinutes().toString().padStart(2, "0");
    const timeStr = `${hours}:${minutes}`;
    // ... akhir helper terakhirmu, mis.:
    return `${dateStr} - ${timeStr}`;
  };

  // === Helper tanggal & jam (WIB) ===
  const DT = (() => {
    // dd/mm/yyyy (WIB). Aman untuk: Date, ISO string, "YYYY-MM-DD"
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

    // HH:mm (WIB). Tidak pernah “ambil mentah” dari string.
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

    // TANGGAL Perkiraan Selesai (bukan jam). Pilih yang ada saja.
    const estimatedDateOnly = (row = {}) => {
      const src =
        row.completion_date ||
        row.estimated_completion ||
        row.pickup_date ||
        row.created_at;
      return dateOnly(src);
    };

    // alias agar pemanggilan lama tidak error
    const timeHHmmRaw = timeHHmmWIB;

    return { dateOnly, timeHHmmWIB, timeHHmmRaw, estimatedDateOnly };
  })();

  // === Helper pasti untuk slot "Waktu Penjemputan" ===
  // Normalisasi rentang waktu → "HH:mm - HH:mm"
  const normalizeWindow = (s) => {
    if (!s) return "-";
    const txt = String(s).trim();
    const m = txt.match(
      /(\d{1,2})[:.]?(\d{2})?\s*[-–]\s*(\d{1,2})[:.]?(\d{2})?/
    );
    if (m) {
      const hh1 = String(m[1]).padStart(2, "0");
      const mm1 = String(m[2] ?? "00").padStart(2, "0");
      const hh2 = String(m[3]).padStart(2, "0");
      const mm2 = String(m[4] ?? "00").padStart(2, "0");
      return `${hh1}:${mm1} - ${hh2}:${mm2}`;
    }
    return txt;
  };

  // Parser fleksibel: terima "YYYY-MM-DD", "dd/mm/yyyy", ISO, atau timestamp → Date (WIB-safe)
  const parseWIBFlexible = (src) => {
    if (!src) return null;

    if (typeof src === "string") {
      // 1) YYYY-MM-DD
      if (/^\d{4}-\d{2}-\d{2}$/.test(src)) {
        const [y, m, d] = src.split("-").map(Number);
        return new Date(y, m - 1, d, 8, 0, 0); // 08:00 lokal
      }
      // 2) dd/mm/yyyy
      const dmy = src.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
      if (dmy) {
        const dd = Number(dmy[1]),
          mm = Number(dmy[2]),
          yy = Number(dmy[3]);
        return new Date(yy, mm - 1, dd, 8, 0, 0); // 08:00 lokal
      }
      // 3) ISO (punya jam) → langsung
      const iso = new Date(src);
      if (!isNaN(iso.getTime())) return iso;

      return null;
    }

    // 4) number / Date
    const d = src instanceof Date ? src : new Date(src);
    return isNaN(d.getTime()) ? null : d;
  };

  // Ubah berbagai bentuk durasi → hari (mirip yang di Pesanan.js)
  const toDays = (value, unit) => {
    if (value == null || value === "") return 0;

    if (unit) {
      const u = String(unit).toLowerCase();
      const n = Number(value);
      if (!isFinite(n)) return 0;
      if (u.includes("menit") || u.includes("minute"))
        return Math.ceil(n / 1440);
      if (u.includes("jam") || u.includes("hour")) return Math.ceil(n / 24);
      return Math.ceil(n);
    }

    if (typeof value === "string") {
      let s = value.toLowerCase();
      const range = s.match(/(\d+(?:[.,]\d+)?)\s*-\s*(\d+(?:[.,]\d+)?)/);
      if (range) s = range[2];

      const mMenit = s.match(/(\d+(?:[.,]\d+)?)\s*menit|minute/);
      if (mMenit)
        return Math.ceil(
          parseFloat((mMenit[1] || "").replace(",", ".")) / 1440
        );

      const mJam = s.match(/(\d+(?:[.,]\d+)?)\s*jam|hour/);
      if (mJam)
        return Math.ceil(parseFloat((mJam[1] || "").replace(",", ".")) / 24);

      const mHari = s.match(/(\d+(?:[.,]\d+)?)\s*hari|day/);
      if (mHari)
        return Math.ceil(parseFloat((mHari[1] || "").replace(",", ".")));

      const num = parseFloat(s.replace(",", "."));
      if (!isNaN(num)) return num <= 24 ? Math.ceil(num / 24) : Math.ceil(num);
      return 0;
    }

    const n = Number(value);
    if (!isFinite(n)) return 0;
    if (n > 1000) return Math.ceil(n / 1440);
    if (n > 24) return Math.ceil(n / 24);
    return Math.ceil(n);
  };

  // === Versi final: sama logika dengan Pesanan.js, tapi parser lebih lengkap ===
  const calculateEstimatedCompletion = (order) => {
    // Basis tanggal: utamakan pickup_date, fallback created_at
    const baseDate =
      parseWIBFlexible(order?.pickup_date) ||
      parseWIBFlexible(order?.created_at);

    if (!baseDate) return "-";

    // Durasi: ambil yang TERPANJANG dari items, fallback service_duration
    let estimatedDays = 0;
    if (Array.isArray(order?.items) && order.items.length) {
      const daysList = order.items.map((it) =>
        toDays(it?.service_duration, it?.service_duration_unit)
      );
      const valid = daysList.filter((d) => Number.isFinite(d) && d > 0);
      estimatedDays = valid.length ? Math.max(...valid) : 0;
    } else {
      estimatedDays = toDays(
        order?.service_duration,
        order?.service_duration_unit
      );
    }
    if (!estimatedDays || !Number.isFinite(estimatedDays)) estimatedDays = 3;

    // Tambah hari
    const est = new Date(baseDate);
    est.setDate(est.getDate() + estimatedDays);

    // Format "dd/mm/yyyy - HH:mm" WIB (langsung string agar konsisten)
    const dateStr = est.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: "Asia/Jakarta",
    });
    const timeStr = new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Jakarta",
    })
      .format(est)
      .replace(".", ":");

    return `${dateStr} - ${timeStr}`;
  };

  const statusPesananOptions = [
    { value: "pending", label: "Order diterima" },
    { value: "pickup", label: "Sepatu di-pickup" },
    { value: "processing", label: "Pencucian dimulai" },
    { value: "qc", label: "QC" },
    { value: "siap_dikirim", label: "Siap Dikirim" },
    { value: "completed", label: "Selesai" },
    { value: "cancelled", label: "Dibatalkan" },
  ];

  const statusPembayaranOptions = [
    { value: "unpaid", label: "Belum Dibayar" },
    { value: "pending_verification", label: "Menunggu Verifikasi" },
    { value: "paid", label: "Sudah Dibayar" },
  ];
  const metodePembayaranOptions = [
    { value: "cash", label: "Cash" },
    { value: "qris", label: "QRIS" },
  ];
  const handleStatusPesananChange = (e) => {
    const newStatus = e.target.value;
    setStatusPesanan(newStatus);
  };

  const handleStatusPembayaranChange = (e) => {
    const newStatus = e.target.value;
    setStatusPembayaran(newStatus);
  };

  const handleMetodePembayaranChange = (e) => {
    const newMethod = e.target.value;
    setMetodePembayaran(newMethod);
  };
  const handleLihatBuktiPembayaran = () => {
    if (orderDetail?.payment_proof) {
      setShowPaymentProofModal(true);
    } else {
      toast.warning("Bukti pembayaran belum tersedia");
    }
  };
  const handleKembaliKeList = () => {
    navigate("/pesanan");
  };
  const handlePerbarui = async () => {
    try {
      setUpdating(true);

      // Cek apakah ada perubahan yang perlu disimpan
      const hasChanges =
        statusPesanan !== originalStatusPesanan ||
        statusPembayaran !== originalStatusPembayaran ||
        metodePembayaran !== originalMetodePembayaran;

      if (!hasChanges) {
        toast.warning("Tidak ada perubahan untuk disimpan");
        return;
      }

      // Update status pesanan jika berubah
      if (statusPesanan !== originalStatusPesanan) {
        const response = await apiClient.updateOrderStatus(
          orderDetail.id,
          statusPesanan
        );
        if (response.status !== "success") {
          throw new Error("Gagal memperbarui status pesanan");
        }
      }

      // Update status pembayaran jika berubah
      if (statusPembayaran !== originalStatusPembayaran) {
        const response = await apiClient.updateOrderPaymentStatus(
          orderDetail.id,
          statusPembayaran
        );
        if (response.status !== "success") {
          throw new Error("Gagal memperbarui status pembayaran");
        }
      }

      // Update metode pembayaran jika berubah
      if (metodePembayaran !== originalMetodePembayaran) {
        const response = await apiClient.updateOrder(orderDetail.id, {
          payment_method: metodePembayaran,
        });
        if (response.status !== "success") {
          throw new Error("Gagal memperbarui metode pembayaran");
        }
      }

      // Update local state dengan nilai baru
      setOrderDetail((prev) => ({
        ...prev,
        status: statusPesanan,
        payment_status: statusPembayaran,
        payment_method: metodePembayaran,
      }));

      // Update nilai asli dengan nilai yang baru disimpan
      setOriginalStatusPesanan(statusPesanan);
      setOriginalStatusPembayaran(statusPembayaran);
      setOriginalMetodePembayaran(metodePembayaran);

      toast.success("Pesanan berhasil diperbarui");
    } catch (error) {
      console.error("Failed to update order:", error);
      toast.error("Gagal memperbarui pesanan: " + error.message);

      // Kembalikan ke nilai asli jika gagal
      setStatusPesanan(originalStatusPesanan);
      setStatusPembayaran(originalStatusPembayaran);
      setMetodePembayaran(originalMetodePembayaran);
    } finally {
      setUpdating(false);
    }
  };

  // Loading state
  if (loading) {
    return React.createElement(
      "div",
      {
        className: "flex justify-center items-center min-h-[400px]",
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
          "Memuat detail pesanan..."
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
          "flex flex-col items-center justify-center min-h-[400px] text-center",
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
          "Gagal memuat detail pesanan"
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
              "bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition-colors",
          },
          "Coba Lagi"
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

  if (typeof window !== "undefined" && !window.__pickupOneShot) {
    window.__pickupOneShot = true;
    const od = orderDetail || {};
    console.log("DEBUG pickup_time_slot sources:", {
      top: {
        pickup_time_slot: od?.pickup_time_slot,
        pickupTimeSlot: od?.pickupTimeSlot,
        waktu_penjemputan: od?.waktu_penjemputan,
        waktuPenjemputan: od?.waktuPenjemputan,
        time_slot: od?.time_slot,
        pickup_time: od?.pickup_time,
      },
      order: od?.order,
      data: od?.data,
      formData: od?.formData,
      metadata: od?.metadata,
      customFields: od?.customFields,
      custom_fields: od?.custom_fields,
      fields: od?.fields,
    });
  }

  return React.createElement(
    "div",
    {
      className: "p-6 space-y-6 bg-[#f2f2f2] min-h-screen",
    },
    [
      // Header
      React.createElement(
        "div",
        {
          key: "header",
        },
        [
          React.createElement(
            "p",
            {
              key: "order-id",
              className: "text-sm text-gray-600 mt-1",
            },
            `ID Pesanan: ${orderDetail.order_number}`
          ),
        ]
      ),

      // 1. Informasi Pelanggan
      React.createElement(
        "div",
        {
          key: "customer-info",
          className: "bg-white rounded-lg shadow-md p-6 mb-6",
        },
        [
          React.createElement(
            "h2",
            {
              key: "customer-title",
              className: "text-xl font-semibold text-gray-900 mb-4",
            },
            "Informasi Pelanggan"
          ),
          React.createElement(
            "div",
            {
              key: "customer-grid",
              className: "space-y-4",
            },
            [
              // Row 1: Nama Lengkap >> Tanggal dan Waktu Pesan >> Nomor Telepon
              React.createElement(
                "div",
                {
                  key: "customer-row-1",
                  className: "grid grid-cols-1 md:grid-cols-3 gap-4",
                },
                [
                  React.createElement(
                    "div",
                    {
                      key: "customer-name",
                      className: "flex flex-col gap-2",
                    },
                    [
                      React.createElement(
                        "span",
                        {
                          key: "name-label",
                          className: "font-semibold text-gray-700",
                        },
                        "Nama Lengkap:"
                      ),
                      React.createElement(
                        "span",
                        {
                          key: "name-value",
                          className: "text-gray-900",
                        },
                        orderDetail.customer_name || "-"
                      ),
                    ]
                  ),

                  React.createElement(
                    "div",
                    {
                      key: "order-date",
                      className: "flex flex-col gap-2",
                    },
                    [
                      React.createElement(
                        "span",
                        {
                          key: "date-label",
                          className: "font-semibold text-gray-700",
                        },
                        "Tanggal & Waktu Pesan:"
                      ),
                      React.createElement(
                        "span",
                        {
                          key: "date-value",
                          className: "text-gray-900",
                        },
                        <>
                          {DT.dateOnly(
                            orderDetail.pickup_date || orderDetail.created_at
                          )}
                          {"  - "}
                          {DT.timeHHmmWIB(
                            orderDetail.created_at || orderDetail.pickup_date
                          )}
                        </>
                      ),
                    ]
                  ),

                  React.createElement(
                    "div",
                    {
                      key: "customer-phone",
                      className: "flex flex-col gap-2",
                    },
                    [
                      React.createElement(
                        "span",
                        {
                          key: "phone-label",
                          className: "font-semibold text-gray-700",
                        },
                        "Nomor Telepon:"
                      ),
                      React.createElement(
                        "span",
                        {
                          key: "phone-value",
                          className: "text-gray-900",
                        },
                        orderDetail.customer_phone || "-"
                      ),
                    ]
                  ),
                ]
              ),
              // Row 2: Alamat Lengkap >> Perkiraan Selesai >> Waktu Penjemputan
              React.createElement(
                "div",
                {
                  key: "customer-row-2",
                  className: "grid grid-cols-1 md:grid-cols-3 gap-4",
                },
                [
                  React.createElement(
                    "div",
                    {
                      key: "customer-address",
                      className: "flex flex-col gap-2",
                    },
                    [
                      React.createElement(
                        "span",
                        {
                          key: "address-label",
                          className: "font-semibold text-gray-700",
                        },
                        "Alamat Lengkap:"
                      ),
                      React.createElement(
                        "span",
                        {
                          key: "address-value",
                          className: "text-gray-900",
                        },
                        orderDetail.customer_address || "-"
                      ),
                    ]
                  ),
                  React.createElement(
                    "div",
                    {
                      key: "completion-date",
                      className: "flex flex-col gap-2",
                    },
                    [
                      React.createElement(
                        "span",
                        {
                          key: "completion-label",
                          className: "font-semibold text-gray-700",
                        },
                        "Perkiraan Selesai:"
                      ),
                      React.createElement(
                        "span",
                        {
                          key: "completion-value",
                          className: "text-gray-900",
                        },
                        (() => {
                          const estStr = String(
                            calculateEstimatedCompletion(orderDetail) || ""
                          );
                          // Ambil hanya TANGGAL (dd/mm/yyyy) dari string estimasi
                          const m = estStr.match(/^(\d{2}\/\d{2}\/\d{4})/);
                          const datePart = m
                            ? m[1]
                            : DT.dateOnly(
                                orderDetail.completion_date ||
                                  orderDetail.pickup_date ||
                                  orderDetail.created_at
                              );

                          // Waktu dikembalikan ke SEMULA: pakai waktu order (created_at → fallback pickup_date)
                          const timePart = DT.timeHHmmWIB(
                            orderDetail.created_at || orderDetail.pickup_date
                          );

                          return `${datePart}  -  ${timePart}`;
                        })()
                      ),
                    ]
                  ),

                  React.createElement(
                    "div",
                    {
                      key: "pickup-time",
                      className: "flex flex-col gap-2",
                    },
                    [
                      React.createElement(
                        "span",
                        {
                          key: "pickup-label",
                          className: "font-semibold text-gray-700",
                        },
                        "Waktu Penjemputan:"
                      ),
                      React.createElement(
                        "span",
                        {
                          key: "pickup-value",
                          className: "text-gray-900",
                        },
                        orderDetail?.pickup_time_slot ||
                          orderDetail?.pickupTimeSlot ||
                          "-"
                      ),
                    ]
                  ),
                ]
              ),
              // Row 3: Status Pesanan
              React.createElement(
                "div",
                {
                  key: "customer-row-3",
                  className: "grid grid-cols-1 gap-4",
                },
                [
                  React.createElement(
                    "div",
                    {
                      key: "status-pesanan",
                      className: "flex flex-col gap-2",
                    },
                    [
                      React.createElement(
                        "span",
                        {
                          key: "status-label",
                          className: "font-semibold text-gray-700",
                        },
                        "Status Pesanan"
                      ),
                      React.createElement(
                        "select",
                        {
                          key: "status-select",
                          value: statusPesanan,
                          onChange: handleStatusPesananChange,
                          disabled: updating || statusPesanan === "cancelled",
                          className:
                            "w-full border border-gray-300 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none disabled:opacity-50",
                        },
                        statusPesananOptions.map((status) =>
                          React.createElement(
                            "option",
                            {
                              key: status.value,
                              value: status.value,
                            },
                            status.label
                          )
                        )
                      ),

                      // Pesan informasi untuk pesanan yang dibatalkan
                      statusPesanan === "cancelled" &&
                        React.createElement(
                          "div",
                          {
                            key: "cancelled-info",
                            className:
                              "bg-red-50 border border-red-200 rounded-md p-3 text-sm text-red-700",
                          },
                          [
                            React.createElement(
                              "p",
                              {
                                key: "cancelled-message",
                                className: "font-medium",
                              },
                              "⚠️ Pesanan Dibatalkan"
                            ),
                            React.createElement(
                              "p",
                              {
                                key: "cancelled-description",
                                className: "mt-1",
                              },
                              "Pesanan yang sudah dibatalkan tidak dapat diubah. Semua field telah dikunci."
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
      ), // 2. Item Pesanan
      React.createElement(
        "div",
        {
          key: "service-info",
          className: "bg-white rounded-lg shadow-md p-6 mb-6",
        },
        [
          React.createElement(
            "h2",
            {
              key: "service-title",
              className: "text-xl font-semibold text-gray-900 mb-4",
            },
            "Item Pesanan"
          ),

          // Display all items
          orderDetail.items && orderDetail.items.length > 0
            ? orderDetail.items.map((item, index) =>
                React.createElement(
                  "div",
                  {
                    key: `item-${index}`,
                    className: `border border-gray-200 rounded-lg p-4 ${
                      index > 0 ? "mt-4" : ""
                    }`,
                  },
                  [
                    React.createElement(
                      "h3",
                      {
                        key: "item-title",
                        className: "text-lg font-semibold text-gray-800 mb-3",
                      },
                      `Sepatu ${index + 1}`
                    ),

                    React.createElement(
                      "div",
                      {
                        key: "item-details",
                        className: "space-y-2",
                      },
                      [
                        React.createElement(
                          "div",
                          {
                            key: "service-name",
                            className: "flex items-center gap-2",
                          },
                          [
                            React.createElement(
                              "span",
                              {
                                key: "service-label",
                                className: "font-semibold text-gray-700 w-32",
                              },
                              "Jenis Layanan:"
                            ),
                            React.createElement(
                              "span",
                              {
                                key: "service-value",
                                className: "text-gray-900",
                              },
                              item.service_name || "-"
                            ),
                          ]
                        ),

                        React.createElement(
                          "div",
                          {
                            key: "perfume-type",
                            className: "flex items-center gap-2",
                          },
                          [
                            React.createElement(
                              "span",
                              {
                                key: "perfume-label",
                                className: "font-semibold text-gray-700 w-32",
                              },
                              "Jenis Parfum:"
                            ),
                            React.createElement(
                              "span",
                              {
                                key: "perfume-value",
                                className: "text-gray-900",
                              },
                              item.perfume_type || orderDetail.perfume_type || "-"
                            ),
                          ]
                        ),

                        React.createElement(
                          "div",
                          {
                            key: "notes-price-row",
                            className: "grid grid-cols-2 gap-4 items-start",
                          },
                          [
                            React.createElement(
                              "div",
                              {
                                key: "service-notes",
                                className: "flex items-start gap-2",
                              },
                              [
                                React.createElement(
                                  "span",
                                  {
                                    key: "notes-label",
                                    className:
                                      "font-semibold text-gray-700 w-32",
                                  },
                                  "Catatan:"
                                ),
                                React.createElement(
                                  "span",
                                  {
                                    key: "notes-value",
                                    className: "text-gray-900",
                                  },
                                  item.special_notes || orderDetail.special_notes || "Tidak ada catatan"
                                ),
                              ]
                            ),

                            React.createElement(
                              "div",
                              {
                                key: "item-price",
                                className: "flex justify-end",
                              },
                              [
                                React.createElement(
                                  "span",
                                  {
                                    key: "price-value",
                                    className: "text-green-600 font-semibold",
                                  },
                                  formatCurrency(item.price)
                                ),
                              ]
                            ),
                          ]
                        ),
                      ]
                    ),
                  ]
                )
              )
            : // Fallback for orders without items (backward compatibility)
              React.createElement(
                "div",
                {
                  key: "fallback-item",
                  className: "border border-gray-200 rounded-lg p-4",
                },
                [
                  React.createElement(
                    "h3",
                    {
                      key: "shoe-title",
                      className: "text-lg font-semibold text-gray-800 mb-3",
                    },
                    "Sepatu 1"
                  ),

                  React.createElement(
                    "div",
                    {
                      key: "shoe-details",
                      className: "space-y-2",
                    },
                    [
                      React.createElement(
                        "div",
                        {
                          key: "service-name",
                          className: "flex items-center gap-2",
                        },
                        [
                          React.createElement(
                            "span",
                            {
                              key: "service-label",
                              className: "font-semibold text-gray-700 w-32",
                            },
                            "Jenis Layanan:"
                          ),
                          React.createElement(
                            "span",
                            {
                              key: "service-value",
                              className: "text-gray-900",
                            },
                            orderDetail.service_name || "-"
                          ),
                        ]
                      ),

                      React.createElement(
                        "div",
                        {
                          key: "perfume-type",
                          className: "flex items-center gap-2",
                        },
                        [
                          React.createElement(
                            "span",
                            {
                              key: "perfume-label",
                              className: "font-semibold text-gray-700 w-32",
                            },
                            "Jenis Parfum:"
                          ),
                          React.createElement(
                            "span",
                            {
                              key: "perfume-value",
                              className: "text-gray-900",
                            },
                            orderDetail.perfume_type || "-"
                          ),
                        ]
                      ),

                      React.createElement(
                        "div",
                        {
                          key: "notes-price-row",
                          className: "grid grid-cols-2 gap-4 items-start",
                        },
                        [
                          React.createElement(
                            "div",
                            {
                              key: "service-notes",
                              className: "flex items-start gap-2",
                            },
                            [
                              React.createElement(
                                "span",
                                {
                                  key: "notes-label",
                                  className: "font-semibold text-gray-700 w-32",
                                },
                                "Catatan:"
                              ),
                              React.createElement(
                                "span",
                                {
                                  key: "notes-value",
                                  className: "text-gray-900",
                                },
                                orderDetail.special_notes || "Tidak ada catatan"
                              ),
                            ]
                          ),

                          React.createElement(
                            "div",
                            {
                              key: "item-price",
                              className: "flex justify-end",
                            },
                            [
                              React.createElement(
                                "span",
                                {
                                  key: "price-value",
                                  className: "text-green-600 font-semibold",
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

      // 4. Informasi Pembayaran
      React.createElement(
        "div",
        {
          key: "payment-info",
          className: "bg-white rounded-lg shadow-md p-6 mb-6",
        },
        [
          React.createElement(
            "h2",
            {
              key: "payment-title",
              className: "text-xl font-semibold text-gray-900 mb-4",
            },
            "Informasi Pembayaran"
          ),
          React.createElement(
            "div",
            {
              key: "payment-grid",
              className: "space-y-4",
            },
            [
              React.createElement(
                "div",
                {
                  key: "payment-status",
                  className: "flex flex-col gap-2",
                },
                [
                  React.createElement(
                    "span",
                    {
                      key: "payment-status-label",
                      className: "font-semibold text-gray-700",
                    },
                    "Status Pembayaran"
                  ),
                  React.createElement(
                    "select",
                    {
                      key: "payment-status-select",
                      value: statusPembayaran,
                      onChange: handleStatusPembayaranChange,
                      disabled: updating || statusPesanan === "cancelled",
                      className:
                        "w-full border border-gray-300 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none disabled:opacity-50",
                    },
                    statusPembayaranOptions.map((status) =>
                      React.createElement(
                        "option",
                        {
                          key: status.value,
                          value: status.value,
                        },
                        status.label
                      )
                    )
                  ),
                ]
              ),

              React.createElement(
                "div",
                {
                  key: "payment-method",
                  className: "flex flex-col gap-2",
                },
                [
                  React.createElement(
                    "span",
                    {
                      key: "method-label",
                      className: "font-semibold text-gray-700",
                    },
                    "Metode Pembayaran"
                  ),
                  React.createElement(
                    "select",
                    {
                      key: "method-select",
                      value: metodePembayaran,
                      onChange: handleMetodePembayaranChange,
                      disabled: updating || statusPesanan === "cancelled",
                      className:
                        "w-full border border-gray-300 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none disabled:opacity-50",
                    },
                    metodePembayaranOptions.map((method) =>
                      React.createElement(
                        "option",
                        {
                          key: method.value,
                          value: method.value,
                        },
                        method.label
                      )
                    )
                  ),
                ]
              ),

              React.createElement(
                "div",
                {
                  key: "payment-proof",
                  className: "flex items-center gap-2",
                },
                [
                  React.createElement(
                    "span",
                    {
                      key: "proof-label",
                      className: "font-semibold text-gray-700",
                    },
                    "Bukti Pembayaran:"
                  ),
                  orderDetail?.payment_proof
                    ? React.createElement(
                        "button",
                        {
                          key: "proof-button",
                          onClick: handleLihatBuktiPembayaran,
                          className:
                            "flex items-center gap-1 bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600 transition-colors",
                        },
                        [
                          React.createElement(Eye, {
                            key: "eye-icon",
                            size: 14,
                          }),
                          "Lihat Bukti",
                        ]
                      )
                    : React.createElement(
                        "span",
                        {
                          key: "no-proof",
                          className: "text-gray-500 text-sm italic",
                        },
                        "Belum ada bukti pembayaran"
                      ),
                ]
              ),
            ]
          ),
        ]
      ),

      // 3. Ringkasan Pesanan
      React.createElement(
        "div",
        {
          key: "order-summary",
          className: "bg-white rounded-lg shadow-md p-6 mb-6",
        },
        [
          React.createElement(
            "h2",
            {
              key: "summary-title",
              className: "text-xl font-semibold text-gray-900 mb-4",
            },
            "Ringkasan Pesanan"
          ),
          React.createElement(
            "div",
            {
              key: "summary-details",
              className: "space-y-3",
            },
            [
              // Jumlah Item
              React.createElement(
                "div",
                {
                  key: "item-count",
                  className: "flex justify-between items-center",
                },
                [
                  React.createElement(
                    "span",
                    {
                      key: "item-label",
                      className: "text-gray-700",
                    },
                    "Jumlah Item:"
                  ),
                  React.createElement(
                    "span",
                    {
                      key: "item-value",
                      className: "font-semibold text-gray-900",
                    },
                    `${orderDetail.items ? orderDetail.items.length : 1} Item`
                  ),
                ]
              ),

              // Service Price
              React.createElement(
                "div",
                {
                  key: "service-price",
                  className: "flex justify-between items-center",
                },
                [
                  React.createElement(
                    "span",
                    {
                      key: "service-label",
                      className: "text-gray-700",
                    },
                    "Harga Layanan:"
                  ),
                  React.createElement(
                    "span",
                    {
                      key: "service-value",
                      className: "font-semibold text-gray-900",
                    },
                    formatCurrency(orderDetail.total_price || 0)
                  ),
                ]
              ),
              // Ongkos Kirim
              React.createElement(
                "div",
                {
                  key: "shipping-cost",
                  className: "flex justify-between items-center",
                },
                [
                  React.createElement(
                    "span",
                    {
                      key: "shipping-label",
                      className: "text-gray-700",
                    },
                    "Ongkos Kirim:"
                  ),
                  React.createElement(
                    "span",
                    {
                      key: "shipping-value",
                      className: "font-semibold text-gray-900",
                    },
                    formatCurrency(orderDetail.delivery_fee || 0)
                  ),
                ]
              ),

              // Divider
              React.createElement("hr", {
                key: "divider",
                className: "border-gray-200",
              }),
              // Total
              React.createElement(
                "div",
                {
                  key: "total-amount",
                  className: "flex justify-between items-center",
                },
                [
                  React.createElement(
                    "span",
                    {
                      key: "total-label",
                      className: "text-lg font-semibold text-gray-700",
                    },
                    "Total:"
                  ),
                  React.createElement(
                    "span",
                    {
                      key: "total-value",
                      className: "text-xl font-bold text-green-600",
                    },
                    formatCurrency(
                      (orderDetail.total_price || 0) +
                        (orderDetail.delivery_fee || 0)
                    )
                  ),
                ]
              ),
            ]
          ),
        ]
      ), // Action Buttons
      React.createElement(
        "div",
        {
          key: "action-buttons",
          className:
            "flex flex-wrap gap-4 justify-end items-center bg-white rounded-lg shadow-md p-6",
        },
        [
          React.createElement(
            "button",
            {
              key: "update-button",
              onClick: handlePerbarui,
              disabled: orderDetail?.status === "cancelled",
              className: `px-4 py-2 rounded transition-colors ${
                orderDetail?.status === "cancelled"
                  ? "bg-gray-400 text-gray-600 cursor-not-allowed"
                  : "bg-[#22939e] text-white hover:bg-[#1a7480]"
              }`,
            },
            "Perbarui Pesanan"
          ),

          React.createElement(
            "button",
            {
              key: "back-to-list-button",
              onClick: handleKembaliKeList,
              className:
                "bg-[#ff9500] text-white px-4 py-2 rounded hover:bg-[#e6850d] transition-colors",
            },
            "Kembali ke Daftar Pesanan"
          ),
        ]
      ),

      // Modal Bukti Pembayaran
      showPaymentProofModal &&
        React.createElement(
          "div",
          {
            key: "payment-proof-modal",
            className:
              "fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50",
            onClick: (e) => {
              if (e.target === e.currentTarget) {
                setShowPaymentProofModal(false);
              }
            },
          },
          [
            React.createElement(
              "div",
              {
                key: "modal-content",
                className:
                  "bg-white rounded-lg p-4 max-w-4xl max-h-[90vh] overflow-auto relative",
              },
              [
                // Header modal dengan title dan close button
                React.createElement(
                  "div",
                  {
                    key: "modal-header",
                    className: "flex justify-between items-center mb-4",
                  },
                  [
                    React.createElement(
                      "h3",
                      {
                        key: "modal-title",
                        className: "text-lg font-semibold text-gray-900",
                      },
                      "Bukti Pembayaran"
                    ),
                    React.createElement(
                      "button",
                      {
                        key: "close-button",
                        onClick: () => setShowPaymentProofModal(false),
                        className:
                          "text-gray-500 hover:text-gray-700 transition-colors",
                      },
                      React.createElement(X, {
                        size: 24,
                      })
                    ),
                  ]
                ),

                // Image content
                React.createElement(
                  "div",
                  {
                    key: "image-container",
                    className: "flex justify-center",
                  },
                  [
                    React.createElement("img", {
                      key: "payment-proof-image",
                      src: `https://api.alasklasikshoesclean.com/uploads/${orderDetail.payment_proof}`,
                      alt: "Bukti Pembayaran",
                      className: "max-w-full max-h-[70vh] object-contain",
                      onError: (e) => {
                        e.target.alt = "Gagal memuat gambar bukti pembayaran";
                        e.target.className = "text-red-500 p-4";
                      },
                    }),
                  ]
                ),
              ]
            ),
          ]
        ),
    ]
  );
};

export default DetailPesanan;
