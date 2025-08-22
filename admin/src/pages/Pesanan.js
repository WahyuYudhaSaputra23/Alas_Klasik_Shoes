import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Printer,
  MessageCircle,
  Eye,
  Trash2,
  Plus,
} from "lucide-react";
import apiClient from "../utils/apiClient.js";

const Pesanan = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("semua");
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedPesanan, setSelectedPesanan] = useState(null);
  const [pesananData, setPesananData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });
  // Fetch data pesanan dari API
  useEffect(() => {
    fetchPesananData();
  }, [pagination.page, pagination.limit, statusFilter]);

  // Handle search with debounce
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (pagination.page !== 1) {
        setPagination((prev) => ({ ...prev, page: 1 }));
      } else {
        fetchPesananData();
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchTerm]);
  const fetchPesananData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Prepare query parameters for pagination and filtering
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        search: searchTerm,
        ...(statusFilter !== "semua" && { status: statusFilter }),
      };

      const response = await apiClient.getOrders(params);
      if (response.status === "success" && response.data) {
        // Handle data structure from API response
        const orders = response.data.orders || response.data;
        const paginationData = response.data.pagination || {};

        setPesananData(orders);
        setPagination((prev) => ({
          ...prev,
          total: paginationData.total || 0,
          totalPages: paginationData.totalPages || 0,
        }));
      } else {
        setError("Gagal memuat data pesanan");
      }
    } catch (error) {
      // If authentication error, show specific message
      if (error.message && error.message.includes("logged in")) {
        setError("Anda perlu login ulang untuk mengakses data pesanan");
      } else {
        setError(error.message || "Gagal memuat data pesanan");
      }
    } finally {
      setLoading(false);
    }
  }; // Filter pesanan berdasarkan pencarian dan status (sekarang hanya digunakan untuk display)
  const filteredPesanan = pesananData; // Data sudah terfilter dari backend

  // Pagination handlers
  const handlePageChange = (newPage) => {
    setPagination((prev) => ({ ...prev, page: newPage }));
  };

  const handleLimitChange = (newLimit) => {
    setPagination((prev) => ({ ...prev, limit: newLimit, page: 1 }));
  };

  const handleStatusFilterChange = (newStatus) => {
    setStatusFilter(newStatus);
    setPagination((prev) => ({ ...prev, page: 1 }));
  };
  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case "completed":
        return "bg-green-100 text-green-800";
      case "processing":
        return "bg-blue-100 text-blue-800";
      case "pickup":
        return "bg-purple-100 text-purple-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "qc":
        return "bg-orange-100 text-orange-800";
      case "siap_dikirim":
        return "bg-cyan-100 text-cyan-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusDisplayName = (status) => {
    switch (status?.toLowerCase()) {
      case "pending":
        return "Order diterima";
      case "pickup":
        return "Sepatu di-pickup";
      case "processing":
        return "Pencucian dimulai";
      case "qc":
        return "QC";
      case "siap_dikirim":
        return "Siap Dikirim";
      case "completed":
        return "Selesai";
      case "cancelled":
        return "Dibatalkan";
      default:
        return status || "Unknown";
    }
  };
  const getPembayaranColor = (status) => {
    switch (status?.toLowerCase()) {
      case "paid":
        return "bg-green-100 text-green-800";
      case "unpaid":
        return "bg-red-100 text-red-800";
      case "pending_verification":
        return "bg-orange-100 text-orange-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getPembayaranDisplayName = (status) => {
    switch (status?.toLowerCase()) {
      case "paid":
        return "Lunas";
      case "unpaid":
        return "Belum Bayar";
      case "pending_verification":
        return "Menunggu Verifikasi";
      default:
        return status || "Unknown";
    }
  };
  const handleDelete = async (pesanan) => {
    try {
      await apiClient.deleteOrder(pesanan.id);
      // Refresh data after deletion
      // If current page has no data after deletion, go to previous page
      if (filteredPesanan.length === 1 && pagination.page > 1) {
        setPagination((prev) => ({ ...prev, page: prev.page - 1 }));
      } else {
        await fetchPesananData();
      }
      setShowDeleteModal(false);
      setSelectedPesanan(null);
    } catch (error) {
      setError("Gagal menghapus pesanan");
    }
  };
  const handlePrint = (pesanan) => {
    navigate(`/pesanan/${pesanan.id}/print`);
  };
  const handleWhatsApp = (pesanan) => {
    // Ambil dari field yang paling mungkin benar
    let phoneNumber = (
      pesanan.customer_phone ||
      pesanan.whatsapp ||
      pesanan.phone ||
      ""
    ).toString();

    // Hanya sisakan digit
    phoneNumber = phoneNumber.replace(/\D/g, "");

    // Jika setelah dibersihkan kosong → hentikan
    if (!phoneNumber) {
      alert("Nomor WhatsApp/telepon tidak tersedia atau tidak valid.");
      return;
    }

    // Normalisasi: 08xxxx → 62xxxxxxxx
    if (phoneNumber.startsWith("0")) {
      phoneNumber = "62" + phoneNumber.slice(1);
    } else if (phoneNumber.startsWith("8")) {
      phoneNumber = "62" + phoneNumber;
    } // jika sudah 62… biarkan apa adanya

    const message = encodeURIComponent(
      `Halo, saya dari Alas Klasik mengenai pesanan ${pesanan.order_number}`
    );
    window.open(`https://wa.me/${phoneNumber}?text=${message}`, "_blank");
  };

  const handleDetail = (pesanan) => {
    // Navigate to detail pesanan page
    navigate(`/pesanan/${pesanan.id}`);
  };

  const handleDeleteClick = (pesanan) => {
    setSelectedPesanan(pesanan);
    setShowDeleteModal(true);
  };

  const handleCloseDeleteModal = () => {
    setShowDeleteModal(false);
    setSelectedPesanan(null);
  };
  const handleConfirmDelete = async () => {
    if (selectedPesanan) {
      await handleDelete(selectedPesanan);
    }
  };

  const handleTambahPesanan = () => {
    navigate("/pesanan/tambah");
  }; // Calculate estimated completion based on service duration

  const calculateEstimatedCompletion = (pesanan) => {
    // Samakan basis perhitungan dengan sisi pelanggan:
    const baseDate =
      parseLocal(pesanan?.pickup_date) || parseLocal(pesanan?.created_at);
    if (!baseDate) return "Belum ditentukan";

    // Hitung durasi (ambil yang TERPANJANG)
    let estimatedDays = 0;
    if (Array.isArray(pesanan?.items) && pesanan.items.length) {
      const daysList = pesanan.items.map((it) =>
        toDays(it?.service_duration, it?.service_duration_unit)
      );
      const valid = daysList.filter((d) => Number.isFinite(d) && d > 0);
      estimatedDays = valid.length ? Math.max(...valid) : 0;
    } else {
      estimatedDays = toDays(
        pesanan?.service_duration,
        pesanan?.service_duration_unit
      );
    }
    if (!estimatedDays || !Number.isFinite(estimatedDays)) estimatedDays = 3;

    // Tambahkan hari ke baseDate
    const completionDate = new Date(baseDate);
    completionDate.setDate(completionDate.getDate() + estimatedDays);

    // Tampilkan: dd/mm/yyyy - HH:mm (jam ambil dari created_at agar konsisten)
    const dateStr = completionDate.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });

    let timeStr = "--:--";
    if (typeof pesanan?.created_at === "string") {
      const m = pesanan.created_at.match(/[T\s](\d{2}):(\d{2})/);
      if (m) timeStr = `${m[1]}:${m[2]}`;
    } else {
      const t = parseLocal(pesanan?.created_at);
      if (t) {
        const hh = String(t.getHours()).padStart(2, "0");
        const mm = String(t.getMinutes()).padStart(2, "0");
        timeStr = `${hh}:${mm}`;
      }
    }

    return `${dateStr} - ${timeStr}`;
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

    // Ambil HH:mm “mentah” dari string bila ada (support :ss, .SSS, Z, +hh:mm)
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

    // Hitung tanggal selesai (DATE ONLY) — basis: pickup_date kalau ada, fallback created_at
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

  // Loading state
  if (loading) {
    return React.createElement(
      "div",
      {
        className: "flex justify-center items-center min-h-screen",
      },
      [
        React.createElement("div", {
          key: "spinner",
          className:
            "animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500",
        }),
        React.createElement(
          "span",
          {
            key: "text",
            className: "ml-3 text-gray-600",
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
        className: "flex justify-center items-center min-h-screen",
      },
      [
        React.createElement(
          "div",
          {
            key: "error",
            className: "text-center",
          },
          [
            React.createElement(
              "div",
              {
                key: "icon",
                className: "text-red-500 text-6xl mb-4",
              },
              "⚠️"
            ),
            React.createElement(
              "h2",
              {
                key: "title",
                className: "text-xl font-semibold text-gray-800 mb-2",
              },
              "Terjadi Kesalahan"
            ),
            React.createElement(
              "p",
              {
                key: "message",
                className: "text-gray-600 mb-4",
              },
              error
            ),
            React.createElement(
              "button",
              {
                key: "retry",
                onClick: fetchPesananData,
                className:
                  "bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition-colors",
              },
              "Coba Lagi"
            ),
          ]
        ),
      ]
    );
  }

  return (
    <div className="p-6 space-y-6">
      {" "}
      {/* Kontrol Filter dan Aksi */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-white p-4 rounded-lg shadow-sm">
        {/* Bar Pencarian */}
        <div className="flex-1 relative">
          <Search
            className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
            size={20}
          />
          <input
            type="text"
            placeholder="Cari berdasarkan ID Pesanan atau Nama Pelanggan"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
          />
        </div>{" "}
        {/* Filter Status */}
        <div className="flex items-center gap-4">
          {" "}
          <select
            value={statusFilter}
            onChange={(e) => handleStatusFilterChange(e.target.value)}
            className="border border-gray-300 rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
          >
            <option value="semua">Status: Semua</option>
            <option value="pending">Order diterima</option>
            <option value="pickup">Sepatu di-pickup</option>
            <option value="processing">Pencucian dimulai</option>
            <option value="qc">QC</option>
            <option value="siap_dikirim">Siap Dikirim</option>
            <option value="completed">Selesai</option>
            <option value="cancelled">Dibatalkan</option>
          </select>
          {/* Tombol Tambah Pesanan */}
          <button
            onClick={handleTambahPesanan}
            className="bg-[#22939e] box-border rounded font-sans text-white text-sm focus:outline-none leading-tight font-bold px-4 py-2 hover:bg-[#1a7480] transition-colors whitespace-nowrap"
          >
            Tambah Pesanan Baru
          </button>
        </div>
      </div>
      {/* Tabel Pesanan */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-4 py-3 text-left  font-semibold text-gray-700 tracking-wider">
                  ID Pesanan
                </th>
                <th className="px-4 py-3 text-left  font-semibold text-gray-700 tracking-wider">
                  Nama Lengkap
                </th>
                <th className="px-4 py-3 text-left  font-semibold text-gray-700 tracking-wider">
                  Tanggal & Waktu Pesanan
                </th>
                <th className="px-4 py-3 text-left  font-semibold text-gray-700 tracking-wider">
                  Perkiraan Selesai
                </th>
                <th className="px-4 py-3 text-left  font-semibold text-gray-700 tracking-wider">
                  Jenis Layanan
                </th>
                <th className="px-4 py-3 text-left  font-semibold text-gray-700 tracking-wider">
                  Status Pesanan
                </th>
                <th className="px-4 py-3 text-left  font-semibold text-gray-700 tracking-wider">
                  Status Pembayaran
                </th>
                <th className="px-4 py-3 text-left  font-semibold text-gray-700 tracking-wider">
                  Catatan
                </th>{" "}
                <th className="px-4 py-3 text-left  font-semibold text-gray-700 tracking-wider">
                  Tindakan
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredPesanan.map((pesanan) => (
                <tr key={pesanan.id} className="hover:bg-gray-50">
                  {" "}
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">
                    {pesanan.order_number || pesanan.id}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700">
                    {pesanan.customer_name}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700">
                    {`${DT.dateOnly(
                      pesanan.pickup_date || pesanan.created_at
                    )}  - ${DT.timeHHmmWIB(
                      pesanan.created_at || pesanan.pickup_date
                    )}
`}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700">
                    {`${DT.estimatedDateOnly(pesanan)}  - ${DT.timeHHmmWIB(
                      pesanan.created_at || pesanan.pickup_date
                    )}`}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700">
                    {pesanan.items && pesanan.items.length > 0
                      ? pesanan.items.length === 1
                        ? pesanan.items[0].service_name
                        : pesanan.items
                            .map((item) => item.service_name)
                            .join(", ")
                      : pesanan.service_name || "Layanan tidak tersedia"}
                  </td>{" "}
                  <td className="px-4 py-3 text-sm text-gray-700">
                    {getStatusDisplayName(pesanan.status)}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700">
                    {getPembayaranDisplayName(pesanan.payment_status)}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700 max-w-xs truncate">
                    {pesanan.items && pesanan.items.length > 0
                      ? pesanan.items
                          .map((item) => item.special_notes)
                          .filter((note) => note && note.trim())
                          .join(", ") || "-"
                      : pesanan.special_notes || "-"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-1">
                      {/* Baris 1: Print dan Rincian */}
                      <div className="flex items-center gap-2">
                        {/* Tombol Print */}
                        <button
                          onClick={() => handlePrint(pesanan)}
                          className="bg-[#ff9500] rounded-[4.2px] w-9 h-5 flex items-center justify-center hover:bg-[#e6870f] transition-colors"
                          title="Print"
                        >
                          <Printer size={12} className="text-white" />
                        </button>

                        {/* Tombol Rincian */}
                        <button
                          onClick={() => handleDetail(pesanan)}
                          className="bg-[#007aff] rounded-[2.2px] w-12 h-5 text-white text-xs flex items-center justify-center hover:bg-[#0056d4] transition-colors"
                          title="Rincian"
                        >
                          Rincian
                        </button>
                      </div>
                      {/* Baris 2: WhatsApp dan Hapus */}
                      <div className="flex items-center gap-2">
                        {/* Tombol WhatsApp */}
                        <button
                          onClick={() => handleWhatsApp(pesanan)}
                          className="bg-[#00b32c] rounded-[4.2px] w-9 h-5 flex items-center justify-center hover:bg-[#009428] transition-colors"
                          title="WhatsApp"
                        >
                          <MessageCircle size={12} className="text-white" />
                        </button>{" "}
                        {/* Tombol Hapus */}
                        <button
                          onClick={() => handleDeleteClick(pesanan)}
                          className="bg-[#ff3b30] rounded-[2.2px] w-12 h-5 text-white text-xs flex items-center justify-center hover:bg-[#e6342a] transition-colors"
                          title="Hapus"
                        >
                          Hapus
                        </button>
                      </div>{" "}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Jika tidak ada data */}
        {filteredPesanan.length === 0 && !loading && (
          <div className="text-center py-8 text-gray-500">
            <p>Tidak ada pesanan yang ditemukan</p>
          </div>
        )}
      </div>
      {/* Pagination Controls */}
      {pagination.totalPages > 1 && (
        <div className="bg-white rounded-lg shadow-md p-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            {/* Page Info */}
            <div className="text-sm text-gray-600">
              Menampilkan {(pagination.page - 1) * pagination.limit + 1} -{" "}
              {Math.min(pagination.page * pagination.limit, pagination.total)}{" "}
              dari {pagination.total} pesanan
            </div>

            {/* Pagination Buttons */}
            <div className="flex items-center gap-2">
              {/* Previous Button */}
              <button
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={pagination.page === 1}
                className={`px-3 py-2 rounded-md text-sm font-medium ${
                  pagination.page === 1
                    ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                    : "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
                }`}
              >
                Sebelumnya
              </button>

              {/* Page Numbers */}
              {(() => {
                const pages = [];
                const maxVisiblePages = 5;
                let startPage = Math.max(
                  1,
                  pagination.page - Math.floor(maxVisiblePages / 2)
                );
                let endPage = Math.min(
                  pagination.totalPages,
                  startPage + maxVisiblePages - 1
                );

                // Adjust startPage if we're near the end
                if (endPage - startPage + 1 < maxVisiblePages) {
                  startPage = Math.max(1, endPage - maxVisiblePages + 1);
                }

                // First page
                if (startPage > 1) {
                  pages.push(
                    <button
                      key={1}
                      onClick={() => handlePageChange(1)}
                      className="px-3 py-2 rounded-md text-sm font-medium bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
                    >
                      1
                    </button>
                  );
                  if (startPage > 2) {
                    pages.push(
                      <span
                        key="start-ellipsis"
                        className="px-2 py-2 text-gray-500"
                      >
                        ...
                      </span>
                    );
                  }
                }

                // Visible pages
                for (let i = startPage; i <= endPage; i++) {
                  pages.push(
                    <button
                      key={i}
                      onClick={() => handlePageChange(i)}
                      className={`px-3 py-2 rounded-md text-sm font-medium ${
                        i === pagination.page
                          ? "bg-[#22939e] text-white"
                          : "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
                      }`}
                    >
                      {i}
                    </button>
                  );
                }

                // Last page
                if (endPage < pagination.totalPages) {
                  if (endPage < pagination.totalPages - 1) {
                    pages.push(
                      <span
                        key="end-ellipsis"
                        className="px-2 py-2 text-gray-500"
                      >
                        ...
                      </span>
                    );
                  }
                  pages.push(
                    <button
                      key={pagination.totalPages}
                      onClick={() => handlePageChange(pagination.totalPages)}
                      className="px-3 py-2 rounded-md text-sm font-medium bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
                    >
                      {pagination.totalPages}
                    </button>
                  );
                }

                return pages;
              })()}

              {/* Next Button */}
              <button
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={pagination.page === pagination.totalPages}
                className={`px-3 py-2 rounded-md text-sm font-medium ${
                  pagination.page === pagination.totalPages
                    ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                    : "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
                }`}
              >
                Selanjutnya
              </button>
            </div>
          </div>
        </div>
      )}{" "}
      {/* Informasi Total */}
      <div className="flex flex-col md:flex-row justify-between items-center text-sm text-gray-600 gap-2">
        <div className="flex items-center gap-4">
          <p>
            Halaman {pagination.page} dari {pagination.totalPages}
          </p>
          <p>Total pesanan: {pagination.total}</p>
        </div>
        {statusFilter !== "semua" && (
          <p className="text-[#22939e] font-medium">
            Filter aktif: {statusFilter}
          </p>
        )}
      </div>
      {/* Modal Konfirmasi Hapus Pesanan */}
      {showDeleteModal && selectedPesanan && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-md mx-4">
            {/* Icon Peringatan */}
            <div className="flex justify-center mb-4">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-red-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"
                  />
                </svg>
              </div>
            </div>
            {/* Judul Modal */}
            <h2 className="text-xl font-bold text-center text-gray-900 mb-2">
              Apakah Anda yakin ingin menghapus pesanan ini?
            </h2>{" "}
            {/* Deskripsi */}
            <p className="text-center text-gray-600 mb-6">
              Tindakan ini tidak dapat dibatalkan. Pesanan{" "}
              <span className="font-semibold">
                {selectedPesanan.order_number || selectedPesanan.id}
              </span>{" "}
              dan semua item terkait akan dihapus secara permanen.
            </p>
            {/* Tombol Aksi */}
            <div className="flex justify-center space-x-3">
              <button
                onClick={handleCloseDeleteModal}
                className="bg-[#5856d6] text-white rounded px-6 py-2 font-bold hover:bg-gray-600 transition-colors"
              >
                Batal
              </button>
              <button
                onClick={handleConfirmDelete}
                className="bg-[#ff3b30] text-white rounded px-6 py-2 font-bold hover:bg-[#e6342a] transition-colors"
              >
                Hapus Pesanan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Pesanan;
