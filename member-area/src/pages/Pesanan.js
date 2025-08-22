import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Package,
  Clock,
  CheckCircle,
  Truck,
  Search,
  Filter,
  Eye,
  MapPin,
  Phone,
  CreditCard,
  Upload,
  X,
} from "lucide-react";
import apiClient from "../utils/apiClient";

const Pesanan = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    totalPages: 0,
    limit: 10,
  });
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [paymentProofFile, setPaymentProofFile] = useState(null);
  const [uploadingProof, setUploadingProof] = useState(false);
  // Get user email from localStorage
  const getUserEmail = () => {
    const userData = localStorage.getItem("userData");
    if (userData) {
      return JSON.parse(userData).email;
    }
    return null;
  };
  // Check if user is logged in
  const isUserLoggedIn = () => {
    const isLoggedIn = localStorage.getItem("isLoggedIn");
    const userData = localStorage.getItem("userData");
    return isLoggedIn === "true" && userData;
  };

  const fetchOrders = useCallback(async (page = 1, status = "") => {
    try {
      setLoading(true);
      setError(null);

      const userEmail = getUserEmail();
      if (!userEmail) {
        setLoading(false);
        return;
      }

      const response = await apiClient.getOrdersByCustomerEmail(userEmail, {
        page,
        limit: 10,
        status,
      });
      if (response.status === "success") {
        setOrders(response.data.orders);
        setPagination(response.data.pagination);
      }
    } catch (error) {
      console.error("Error fetching orders:", error);
      setError("Gagal memuat data pesanan. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Check login status and fetch orders
  useEffect(() => {
    const isLoggedIn = localStorage.getItem("isLoggedIn");
    if (!isLoggedIn || isLoggedIn !== "true") {
      setLoading(false);
      return;
    }

    fetchOrders();
  }, [navigate, fetchOrders]);

  // Helper functions for status mapping
  const getStatusDisplay = (status) => {
    const statusMap = {
      pending: { text: "Order Diterima", type: "pickup" },
      pickup: { text: "Sepatu di-pickup", type: "pickup" },
      processing: { text: "Pencucian dimulai", type: "processing" },
      qc: { text: "QC", type: "processing" },
      siap_dikirim: { text: "Siap Dikirim", type: "processing" },
      completed: { text: "Selesai", type: "completed" },
      cancelled: { text: "Dibatalkan", type: "cancelled" },
    };
    return statusMap[status] || { text: status, type: "pending" };
  };

  const getPaymentStatusDisplay = (paymentStatus) => {
    const statusMap = {
      unpaid: "Belum Dibayar",
      pending_verification: "Menunggu Verifikasi",
      paid: "Sudah Dibayar",
    };
    return statusMap[paymentStatus] || paymentStatus;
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
    return `${dateStr} - ${timeStr}`;
  }; // Calculate estimated completion date based on order date + service duration
  // === Helpers tampilan tanggal/waktu (Asia/Jakarta) ===

  // Deteksi "YYYY-MM-DD"
  const isYMD = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

  // Parse "YYYY-MM-DD" sebagai tanggal LOKAL (hindari geser 07:00)
  const parseLocalYMD = (s) => {
    if (!isYMD(s)) return null;
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d, 0, 0, 0);
  };

  // Format hanya TANGGAL (dd/mm/yyyy) → sumber: pickup_date (fallback created_at)
  const formatDateOnlyLocal = (input) => {
    if (!input) return "-";
    let d = null;
    if (input instanceof Date) d = input;
    else if (typeof input === "string" && isYMD(input))
      d = parseLocalYMD(input);
    else d = new Date(input);
    if (!d || Number.isNaN(d.getTime())) return "-";
    return d.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: "Asia/Jakarta",
    });
  };

  // Selalu konversi ke WIB (Asia/Jakarta), jangan baca HH:mm mentah dari string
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

  // Satu pintu: gabungkan tanggal (pickup_date) + jam (created_at)
  const displayOrderDateTime = (order) => {
    const dateSrc = order && (order.pickup_date || order.created_at);
    const timeSrc = order && (order.created_at || order.pickup_date);
    const datePart = formatDateOnlyLocal(dateSrc);
    const timePart = timeHHmmWIB(timeSrc); // <-- pakai WIB

    return (
      <>
        <div>{datePart}</div>
        <div>- {timePart}</div>
      </>
    );
  };

  // Hitung Perkiraan Selesai: berbasis pickup_date (fallback created_at),
  // dan untuk banyak layanan ambil durasi TERLAMA (bukan penjumlahan).
  const calculateEstimatedCompletion = (order) => {
    // Parse string 'YYYY-MM-DD' sebagai tanggal lokal agar tidak geser zona waktu.
    const parseLocal = (s) => {
      if (!s) return null;
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
        const [y, m, d] = s.split("-").map(Number);
        return new Date(y, m - 1, d, 8, 0, 0); // default 08:00 jika tanpa jam
      }
      const dte = new Date(s);
      return isNaN(dte.getTime()) ? null : dte; // kalau sudah ada jam, dipertahankan
    };

    // Ubah berbagai bentuk durasi (menit/jam/hari atau string "2-3 hari"/"48 jam"/"90 menit") -> hari
    const toDays = (value, unit) => {
      if (value == null || value === "") return 0;

      // Jika ada unit eksplisit dari backend
      if (unit) {
        const u = String(unit).toLowerCase();
        const n = Number(value);
        if (!isFinite(n)) return 0;
        if (u.includes("menit") || u.includes("minute"))
          return Math.ceil(n / 1440);
        if (u.includes("jam") || u.includes("hour")) return Math.ceil(n / 24);
        return Math.ceil(n); // anggap hari
      }

      // Jika string bebas, contoh: "2-3 hari", "48 jam", "90 menit"
      if (typeof value === "string") {
        const v = value.toLowerCase();
        const range = v.match(/(\d+(?:[.,]\d+)?)\s*-\s*(\d+(?:[.,]\d+)?)/);
        if (range) value = range[2]; // pakai batas atas
        const mMenit = v.match(/(\d+(?:[.,]\d+)?)\s*menit/);
        if (mMenit)
          return Math.ceil(parseFloat(mMenit[1].replace(",", ".")) / 1440);
        const mJam = v.match(/(\d+(?:[.,]\d+)?)\s*jam/);
        if (mJam) return Math.ceil(parseFloat(mJam[1].replace(",", ".")) / 24);
        const mHari = v.match(/(\d+(?:[.,]\d+)?)\s*hari/);
        if (mHari) return Math.ceil(parseFloat(mHari[1].replace(",", ".")));
        const num = parseFloat(v.replace(",", "."));
        if (!isNaN(num))
          return num <= 24 ? Math.ceil(num / 24) : Math.ceil(num);
        return 0;
      }

      // Angka tanpa unit: heuristik aman
      const n = Number(value);
      if (!isFinite(n)) return 0;
      if (n > 1000) return Math.ceil(n / 1440); // menit
      if (n > 24) return Math.ceil(n / 24); // jam
      return Math.ceil(n); // hari
    };

    const baseDate =
      parseLocal(order?.pickup_date) || parseLocal(order?.created_at);
    if (!baseDate) return "Belum ditentukan";

    let estimatedDays = 0;

    if (Array.isArray(order?.items) && order.items.length) {
      const daysList = order.items.map((it) =>
        toDays(it?.service_duration, it?.service_duration_unit)
      );
      // ====== Aturan agregasi: ambil durasi TERLAMA ======
      estimatedDays = Math.max(
        ...daysList.filter((d) => Number.isFinite(d) && d > 0)
      );
    } else {
      estimatedDays = toDays(
        order?.service_duration,
        order?.service_duration_unit
      );
    }

    if (!estimatedDays || !Number.isFinite(estimatedDays)) {
      estimatedDays = 3; // fallback aman jika data durasi tidak tersedia
    }

    const estimatedDate = new Date(baseDate);
    estimatedDate.setDate(estimatedDate.getDate() + estimatedDays);

    return estimatedDate;
  };

  // Tampilkan Perkiraan Selesai: tanggal dari kalkulasi, jam dari waktu order (created_at)
  const displayEstimatedCompletion = (order) => {
    // Ambil hasil kalkulasi; idealnya calculateEstimatedCompletion mengembalikan Date.
    const est = calculateEstimatedCompletion(order);

    // Normalisasi sumber tanggal:
    // - kalau est berupa string "dd/mm/yyyy ..." → ubah ke Date (midnight WIB)
    // - kalau Date langsung → pakai
    // - fallback ke pickup_date / created_at
    let dateSrc = est;
    if (typeof est === "string") {
      const m = est.match(/(\d{2})\/(\d{2})\/(\d{4})/);
      if (m) {
        const dd = Number(m[1]),
          mm = Number(m[2]),
          yy = Number(m[3]);
        dateSrc = new Date(yy, mm - 1, dd, 0, 0, 0); // lokal, aman WIB saat diformat
      }
    }
    if (!dateSrc) dateSrc = order?.pickup_date || order?.created_at;

    // Format tanggal (WIB) – pakai fallback lokal yang sudah ada di fungsi ini
    const datePart = (() => {
      if (!dateSrc) return "-";
      if (typeof dateSrc === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateSrc)) {
        const [y, m, d] = dateSrc.split("-").map(Number);
        return new Date(y, m - 1, d, 0, 0, 0).toLocaleDateString("id-ID", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          timeZone: "Asia/Jakarta",
        });
      }
      const d = dateSrc instanceof Date ? dateSrc : new Date(dateSrc);
      if (Number.isNaN(d.getTime())) return "-";
      return d.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        timeZone: "Asia/Jakarta",
      });
    })();

    // Format jam:menit selalu WIB dari created_at (atau pickup_date kalau tidak ada created_at)
    const timePart = timeHHmmWIB(order?.created_at || order?.pickup_date);

    return (
      <>
        <div>{datePart}</div>
        <div>- {timePart}</div>
      </>
    );
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      const allowedTypes = ["image/jpeg", "image/jpg", "image/png"];
      if (!allowedTypes.includes(file.type)) {
        alert("Format file tidak didukung. Gunakan JPG, JPEG, atau PNG.");
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert("Ukuran file terlalu besar. Maksimal 5MB.");
        return;
      }

      setPaymentProofFile(file);
    }
  };
  const submitPaymentProof = async () => {
    if (!paymentProofFile || !selectedOrder) {
      alert("Silakan pilih file bukti pembayaran terlebih dahulu.");
      return;
    }

    try {
      setUploadingProof(true);

      // Create FormData for file upload
      const formData = new FormData();
      formData.append("payment_proof", paymentProofFile);

      // Upload payment proof using the new customer endpoint
      const response = await apiClient.uploadPaymentProof(
        selectedOrder.id,
        formData
      );

      if (response.status === "success") {
        alert(
          "Bukti pembayaran berhasil diunggah! Status pembayaran Anda akan diverifikasi oleh admin."
        );

        // Refresh orders to show updated status
        await fetchOrders();

        // Close modal
        setShowPaymentModal(false);
        setSelectedOrder(null);
        setPaymentProofFile(null);
      } else {
        throw new Error(
          response.message || "Gagal mengunggah bukti pembayaran"
        );
      }
    } catch (error) {
      console.error("Error uploading payment proof:", error);
      alert("Gagal mengunggah bukti pembayaran: " + error.message);
    } finally {
      setUploadingProof(false);
    }
  };
  const closePaymentModal = () => {
    setShowPaymentModal(false);
    setSelectedOrder(null);
    setPaymentProofFile(null);
  };

  const handlePayment = (order) => {
    // Navigate to OrderForm with payment mode and pre-filled order data
    navigate("/order", {
      state: {
        isPaymentMode: true,
        orderData: order,
      },
    });
  };
  const handleCancelOrder = async (order) => {
    // Create more informative confirmation message based on payment status
    let confirmMessage = `Apakah Anda yakin ingin membatalkan pesanan ${order.order_number}?`;

    if (order.payment_status === "paid") {
      confirmMessage +=
        "\n\nPesanan ini sudah dibayar. Pembatalan mungkin memerlukan proses refund. Silakan hubungi admin untuk informasi lebih lanjut.";
    } else if (order.payment_status === "pending_verification") {
      confirmMessage +=
        "\n\nBukti pembayaran sedang dalam verifikasi. Pembatalan akan menghentikan proses verifikasi.";
    }

    confirmMessage += "\n\nTindakan ini tidak dapat dibatalkan.";
    if (window.confirm(confirmMessage)) {
      try {
        const userEmail = getUserEmail();
        const response = await apiClient.updateOrderStatus(
          order.id,
          "cancelled",
          userEmail
        );

        if (response.status === "success") {
          let successMessage = "Pesanan berhasil dibatalkan.";

          if (order.payment_status === "paid") {
            successMessage +=
              "\n\nUntuk proses refund, silakan hubungi admin atau customer service.";
          }

          alert(successMessage);

          // Refresh orders to show updated status
          await fetchOrders();
        } else {
          throw new Error(response.message || "Gagal membatalkan pesanan");
        }
      } catch (error) {
        console.error("Error cancelling order:", error);
        alert("Gagal membatalkan pesanan: " + error.message);
      }
    }
  };

  const filteredOrders = orders.filter((order) => {
    const q = (searchTerm || "").trim().toLowerCase();
    if (!q) return true;

    const inOrderNo = order?.order_number?.toLowerCase().includes(q);
    const inService = order?.service_name?.toLowerCase().includes(q);
    const inItemsService =
      Array.isArray(order?.items) &&
      order.items.some((it) => it?.service_name?.toLowerCase().includes(q));

    // Catatan (order-level dan item-level)
    const orderNotesStr = (
      order?.special_notes ||
      order?.notes ||
      order?.catatan ||
      ""
    ).toLowerCase();
    const inOrderNotes = orderNotesStr.includes(q);
    const inItemsNotes =
      Array.isArray(order?.items) &&
      order.items.some((it) =>
        (it?.special_notes || it?.notes || it?.catatan || "")
          .toLowerCase()
          .includes(q)
      );

    const inCustomer = order?.customer_name?.toLowerCase().includes(q);

    return (
      inOrderNo ||
      inService ||
      inItemsService ||
      inCustomer ||
      inOrderNotes ||
      inItemsNotes
    );
  });

  return (
    <div className="min-h-screen bg-[#fdfdfd]">
      {/* Loading State */}
      {loading && (
        <div className="flex justify-center items-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#22939e] mx-auto mb-4"></div>
            <p className="text-gray-600">Memuat data pesanan...</p>
          </div>
        </div>
      )}
      {/* Error State */}
      {error && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
            <p className="text-red-600">{error}</p>
            <button
              onClick={() => fetchOrders()}
              className="mt-2 bg-[#22939e] text-white px-4 py-2 rounded-lg hover:bg-[#1a7480] transition-colors cursor-pointer"
            >
              Coba Lagi
            </button>
          </div>
        </div>
      )}{" "}
      {/* Content - only show when not loading */}
      {!loading && !error && (
        <>
          {/* Not Logged In State */}
          {!isUserLoggedIn() && (
            <section className="py-12 bg-white">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center py-12">
                  <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    Akses Terbatas
                  </h3>
                  <p className="text-gray-600 mb-6">
                    Silakan masuk ke akun Anda untuk melihat pesanan
                  </p>
                  <button
                    onClick={() => navigate("/login")}
                    className="bg-[#22939e] text-white px-6 py-3 rounded-lg hover:bg-[#1a7480] transition-colors cursor-pointer"
                  >
                    Masuk ke Akun
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* Logged In Content */}
          {isUserLoggedIn() && (
            <>
              {/* Orders Table Section */}
              <section className="py-12 bg-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                  {/* Search */}
                  <div className="mb-8">
                    <div className="flex flex-row flex-wrap items-center gap-4 justify-between">
                      {/* Input search melebar */}
                      <div className="relative flex-1 min-w-0">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                        <input
                          type="text"
                          placeholder="Cari Pesanan..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#22939e] focus:border-transparent"
                        />
                      </div>

                      {/* Dropdown status di kanan */}
                      <div className="w-44 sm:w-56 shrink-0">
                        <select
                          value={selectedStatus}
                          onChange={(e) => {
                            const v = e.target.value;
                            setSelectedStatus(v);
                            fetchOrders(1, v); // load ulang dengan filter status
                          }}
                          className="w-full px-3 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#22939e] focus:border-transparent"
                        >
                          <option value="">Status: Semua</option>
                          <option value="pending">Order diterima</option>
                          <option value="pickup">Sepatu di-pickup</option>
                          <option value="processing">Pencucian dimulai</option>
                          <option value="qc">QC</option>
                          <option value="siap_dikirim">Siap Dikirim</option>
                          <option value="completed">Selesai</option>
                          <option value="cancelled">Dibatalkan</option>
                        </select>
                      </div>
                    </div>
                  </div>
                  {/* Empty State */}
                  {filteredOrders.length === 0 && (
                    <div className="text-center py-12">
                      <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        Belum Ada Pesanan
                      </h3>
                      <p className="text-gray-600 mb-6">
                        Anda belum memiliki pesanan apapun
                      </p>
                      <button
                        onClick={() => navigate("/layanan")}
                        className="bg-[#22939e] text-white px-6 py-3 rounded-lg hover:bg-[#1a7480] transition-colors cursor-pointer"
                      >
                        Buat Pesanan Pertama
                      </button>
                    </div>
                  )}{" "}
                  {/* Orders Table */}{" "}
                  {filteredOrders.length > 0 && (
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-gray-50 border-b border-gray-200">
                            <tr>
                              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                                ID Pesanan
                              </th>
                              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                                Tanggal & Waktu Pesanan
                              </th>
                              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                                Perkiraan Selesai
                              </th>
                              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                                Layanan
                              </th>
                              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                                Catatan
                              </th>
                              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                                Status
                              </th>
                              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                                Status Pembayaran
                              </th>
                              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                                Tindakan
                              </th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            {filteredOrders.length === 0 ? (
                              <tr>
                                <td
                                  colSpan="8"
                                  className="px-6 py-16 text-center"
                                >
                                  <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                                  <h3 className="text-xl font-semibold text-gray-900 mb-2">
                                    Tidak ada pesanan
                                  </h3>
                                  <p className="text-gray-600">
                                    Belum ada pesanan yang sesuai dengan
                                    pencarian Anda
                                  </p>
                                </td>
                              </tr>
                            ) : (
                              filteredOrders.map((order) => {
                                const statusDisplay = getStatusDisplay(
                                  order.status
                                );
                                const paymentStatusDisplay =
                                  getPaymentStatusDisplay(order.payment_status);
                                return (
                                  <tr
                                    key={order.id}
                                    className="hover:bg-gray-50 transition-colors"
                                  >
                                    <td className="px-6 py-4 text-sm font-medium text-gray-900">
                                      {order.order_number}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-black">
                                      {displayOrderDateTime(order)}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-black">
                                      {displayEstimatedCompletion(order)}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-gray-900">
                                      {order.items && order.items.length > 0
                                        ? order.items.length === 1
                                          ? order.items[0].service_name
                                          : order.items
                                              .map((item) => item.service_name)
                                              .join(", ")
                                        : order.service_name ||
                                          "Layanan tidak ditemukan"}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-black max-w-xs truncate">
                                      {order.items && order.items.length > 0
                                        ? order.items
                                            .map((item) => item.special_notes)
                                            .filter(
                                              (note) =>
                                                note && note.trim() !== ""
                                            )
                                            .join(", ") || "-"
                                        : order.special_notes || "-"}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-black">
                                      {statusDisplay.text}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-black">
                                      {paymentStatusDisplay}
                                    </td>
                                    <td className="px-6 py-4">
                                      <div className="flex gap-2">
                                        {/* Button Bayar - untuk pesanan yang belum dibayar dan belum cancelled/completed */}
                                        {order.payment_status === "unpaid" &&
                                          order.status !== "cancelled" &&
                                          order.status !== "completed" && (
                                            <button
                                              className="px-4 py-2 bg-[#2563eb] text-white text-sm rounded-lg hover:bg-[#1d4ed8] transition-colors flex items-center gap-2 cursor-pointer"
                                              onClick={() =>
                                                handlePayment(order)
                                              }
                                            >
                                              <CreditCard className="w-4 h-4" />
                                              Bayar
                                            </button>
                                          )}

                                        {/* Button Batalkan - hanya untuk pesanan pending (belum diperbarui admin) */}
                                        {order.status === "pending" && (
                                          <button
                                            className="px-4 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 transition-colors cursor-pointer"
                                            onClick={() =>
                                              handleCancelOrder(order)
                                            }
                                            title="Batalkan pesanan ini"
                                          >
                                            Batalkan
                                          </button>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>
                      {/* Pagination */}
                      {pagination.totalPages > 1 && (
                        <div className="flex items-center justify-between border-t border-gray-200 bg-white px-6 py-4">
                          <div className="flex flex-1 justify-between sm:hidden">
                            <button
                              onClick={() =>
                                fetchOrders(pagination.page - 1, selectedStatus)
                              }
                              disabled={pagination.page <= 1}
                              className="relative inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                            >
                              Previous
                            </button>
                            <button
                              onClick={() =>
                                fetchOrders(pagination.page + 1, selectedStatus)
                              }
                              disabled={
                                pagination.page >= pagination.totalPages
                              }
                              className="relative ml-3 inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                            >
                              Next
                            </button>
                          </div>
                          <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
                            <div>
                              <p className="text-sm text-gray-700">
                                Showing{" "}
                                <span className="font-medium">
                                  {(pagination.page - 1) * pagination.limit + 1}
                                </span>{" "}
                                to{" "}
                                <span className="font-medium">
                                  {Math.min(
                                    pagination.page * pagination.limit,
                                    pagination.total
                                  )}
                                </span>{" "}
                                of{" "}
                                <span className="font-medium">
                                  {pagination.total}
                                </span>{" "}
                                results
                              </p>
                            </div>
                            <div>
                              <nav
                                className="isolate inline-flex -space-x-px rounded-md shadow-sm"
                                aria-label="Pagination"
                              >
                                <button
                                  onClick={() =>
                                    fetchOrders(pagination.page - 1)
                                  }
                                  disabled={pagination.page <= 1}
                                  className="relative inline-flex items-center rounded-l-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                                >
                                  <span className="sr-only">Previous</span>
                                  <svg
                                    className="h-5 w-5"
                                    viewBox="0 0 20 20"
                                    fill="currentColor"
                                    aria-hidden="true"
                                  >
                                    <path
                                      fillRule="evenodd"
                                      d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z"
                                      clipRule="evenodd"
                                    />
                                  </svg>
                                </button>

                                {/* Page numbers */}
                                {Array.from(
                                  {
                                    length: Math.min(5, pagination.totalPages),
                                  },
                                  (_, i) => {
                                    let pageNum;
                                    if (pagination.totalPages <= 5) {
                                      pageNum = i + 1;
                                    } else if (pagination.page <= 3) {
                                      pageNum = i + 1;
                                    } else if (
                                      pagination.page >=
                                      pagination.totalPages - 2
                                    ) {
                                      pageNum = pagination.totalPages - 4 + i;
                                    } else {
                                      pageNum = pagination.page - 2 + i;
                                    }

                                    return (
                                      <button
                                        key={pageNum}
                                        onClick={() =>
                                          fetchOrders(pageNum, selectedStatus)
                                        }
                                        className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold cursor-pointer ${
                                          pageNum === pagination.page
                                            ? "z-10 bg-[#22939e] text-white focus:z-20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22939e]"
                                            : "text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0"
                                        }`}
                                      >
                                        {pageNum}
                                      </button>
                                    );
                                  }
                                )}

                                <button
                                  onClick={() =>
                                    fetchOrders(
                                      pagination.page + 1,
                                      selectedStatus
                                    )
                                  }
                                  disabled={
                                    pagination.page >= pagination.totalPages
                                  }
                                  className="relative inline-flex items-center rounded-r-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                                >
                                  <span className="sr-only">Next</span>
                                  <svg
                                    className="h-5 w-5"
                                    viewBox="0 0 20 20"
                                    fill="currentColor"
                                    aria-hidden="true"
                                  >
                                    <path
                                      fillRule="evenodd"
                                      d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z"
                                      clipRule="evenodd"
                                    />
                                  </svg>
                                </button>
                              </nav>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </section>
            </>
          )}
        </>
      )}
      {/* Payment Proof Upload Modal */}
      {showPaymentModal && selectedOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900">
                Upload Bukti Pembayaran
              </h3>
              <button
                onClick={closePaymentModal}
                className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-600 mb-2">
                  <span className="font-semibold">Pesanan:</span>{" "}
                  {selectedOrder.order_number}
                </p>
                <p className="text-sm text-gray-600 mb-4">
                  <span className="font-semibold">Total Pembayaran:</span>{" "}
                  {apiClient.formatCurrency(selectedOrder.total_price || 0)}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Pilih File Bukti Pembayaran
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                  <input
                    type="file"
                    accept="image/jpeg,image/jpg,image/png"
                    onChange={handleFileChange}
                    className="hidden"
                    id="payment-proof-upload"
                  />
                  <label
                    htmlFor="payment-proof-upload"
                    className="cursor-pointer flex flex-col items-center"
                  >
                    <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center mb-3">
                      <Upload className="w-6 h-6 text-gray-400" />
                    </div>
                    <p className="text-gray-600 mb-1">
                      Klik untuk memilih file
                    </p>
                    <p className="text-xs text-gray-500">
                      Format: JPG, JPEG, PNG (Max: 5MB)
                    </p>
                  </label>

                  {paymentProofFile && (
                    <div className="mt-4 p-3 bg-green-50 rounded-lg">
                      <p className="text-sm text-green-600 font-medium">
                        File terpilih: {paymentProofFile.name}
                      </p>
                      <p className="text-xs text-green-500">
                        Ukuran:{" "}
                        {(paymentProofFile.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-sm text-blue-800">
                  <span className="font-semibold">Informasi:</span> Setelah
                  mengunggah bukti pembayaran, status pembayaran Anda akan
                  berubah menjadi "Menunggu Verifikasi" dan akan diverifikasi
                  oleh admin dalam 1x24 jam.{" "}
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={closePaymentModal}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                  disabled={uploadingProof}
                >
                  Batal
                </button>
                <button
                  onClick={submitPaymentProof}
                  disabled={!paymentProofFile || uploadingProof}
                  className="flex-1 px-4 py-2 bg-[#22939e] text-white rounded-lg hover:bg-[#1a7480] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                >
                  {uploadingProof ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Mengunggah...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      Upload Bukti
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Pesanan;
