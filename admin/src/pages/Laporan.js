import React, { useState, useEffect } from "react";
import {
  Search,
  Calendar,
  Download,
  RefreshCw,
  TrendingUp,
  Users,
  Package,
  DollarSign,
} from "lucide-react";
import apiClient from "../utils/apiClient.js";
import { useAuth } from "../utils/authContext.js";
import { toast, confirm as niceConfirm } from "../utils/niceAlert.js";

const Laporan = () => {
  const { isAuthenticated } = useAuth();
  const [activeFilter, setActiveFilter] = useState("Harian");

  // Set default dates to today for daily filter
  const today = new Date();

  const [startDate, setStartDate] = useState(today.toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState(today.toISOString().split("T")[0]);

  // --- Tambahan: helper validasi rentang tanggal ---
  const isEndBeforeStart = (start, end) => {
    // start & end format "YYYY-MM-DD"
    if (!start || !end) return false;
    return new Date(end) < new Date(start);
  };
  // State for API data
  const [reportData, setReportData] = useState({
    transactions: [],
    allTransactions: [], // Store all transactions for summary calculation
    summary: null,
    loading: true,
    error: null,
  });
  const [refreshing, setRefreshing] = useState(false);

  // Pagination state
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 50, // Default to 50 items as requested
    total: 0,
    totalPages: 0,
  });

  const filterOptions = ["Harian", "Mingguan", "Bulanan"];
  // Fetch report data from API
  useEffect(() => {
    if (isAuthenticated) {
      fetchReportData();
    }
  }, [
    isAuthenticated,
    activeFilter,
    startDate,
    endDate,
    pagination.page,
    pagination.limit,
  ]);
  const fetchReportData = async () => {
    try {
      setReportData((prev) => ({ ...prev, loading: true, error: null }));

      // Ensure dates are provided
      if (!startDate || !endDate) {
        throw new Error("Tanggal mulai dan akhir harus diisi");
      }

      // --- Tambahan: validasi rentang tanggal (backup) ---
      if (isEndBeforeStart(startDate, endDate)) {
        const msg = "Tanggal akhir tidak boleh lebih kecil dari tanggal awal.";
        toast.warning(msg);
        setReportData((prev) => ({ ...prev, loading: false, error: msg }));
        return; // hentikan fetch
      }

      // Prepare parameters for filtering
      const params = {
        start_date: startDate,
        end_date: endDate,
        period: activeFilter.toLowerCase(),
        page: pagination.page,
        limit: pagination.limit,
      };

      // Also get all transactions for summary calculation (without pagination)
      const summaryParams = {
        start_date: startDate,
        end_date: endDate,
        period: activeFilter.toLowerCase(),
        // Get a large number to ensure we get all transactions for summary
        page: 1,
        limit: 10000,
      };

      // Fetch both paginated data and all data for summary
      const [
        transactionsResponse,
        summaryTransactionsResponse,
        dashboardResponse,
      ] = await Promise.all([
        apiClient.getOrders(params),
        apiClient.getOrders(summaryParams),
        apiClient.getDashboardSummary(),
        // Temporarily disable revenue report until backend is fixed
        // apiClient.getRevenueReport(activeFilter.toLowerCase(), startDate, endDate)
      ]);

      // Process paginated transactions data
      let transactions = [];
      let paginationData = {};
      if (
        transactionsResponse.status === "success" &&
        transactionsResponse.data
      ) {
        transactions =
          transactionsResponse.data.orders || transactionsResponse.data || [];
        paginationData = transactionsResponse.data.pagination || {};
      }

      // Debug: Log first transaction to see its structure
      if (transactions.length > 0) {
        console.log("Sample transaction data:", transactions[0]);
        if (transactions[0].items) {
          console.log("Sample transaction items:", transactions[0].items);
        }
      }

      // Process all transactions for summary
      let allTransactions = [];
      if (
        summaryTransactionsResponse.status === "success" &&
        summaryTransactionsResponse.data
      ) {
        allTransactions =
          summaryTransactionsResponse.data.orders ||
          summaryTransactionsResponse.data ||
          [];
      }

      // Process summary data
      let summaryData = null;
      if (dashboardResponse.status === "success" && dashboardResponse.data) {
        summaryData = dashboardResponse.data.summary;
      }

      // Filter transactions by date range
      const filteredTransactions = transactions.filter((transaction) => {
        const transactionDate = new Date(transaction.created_at);
        const start = new Date(startDate);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999); // Include the entire end date
        return transactionDate >= start && transactionDate <= end;
      });

      // Filter all transactions by date range for summary
      const filteredAllTransactions = allTransactions.filter((transaction) => {
        const transactionDate = new Date(transaction.created_at);
        const start = new Date(startDate);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999); // Include the entire end date
        return transactionDate >= start && transactionDate <= end;
      });

      // Update pagination info
      setPagination((prev) => ({
        ...prev,
        total: paginationData.total || filteredAllTransactions.length,
        totalPages:
          paginationData.totalPages ||
          Math.ceil(filteredAllTransactions.length / prev.limit),
      }));

      setReportData({
        transactions: filteredTransactions,
        allTransactions: filteredAllTransactions, // Store all transactions for summary
        summary: summaryData,
        loading: false,
        error: null,
      });
    } catch (error) {
      console.error("Error fetching report data:", error);
      setReportData((prev) => ({
        ...prev,
        loading: false,
        error: error.message || "Failed to load report data",
      }));
    }
  };
  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchReportData();
    setRefreshing(false);
  };

  // Pagination handlers
  const handlePageChange = (newPage) => {
    setPagination((prev) => ({ ...prev, page: newPage }));
  };

  const handleLimitChange = (newLimit) => {
    setPagination((prev) => ({ ...prev, limit: newLimit, page: 1 }));
  }; // Calculate summary data from all transactions (not just current page)

  // --- Tambahan: handler perubahan tanggal dengan alert ---
  const handleStartDateChange = (value) => {
    if (isEndBeforeStart(value, endDate)) {
      toast.warning("Tanggal akhir tidak boleh lebih kecil dari tanggal awal.");
      return; // tolak perubahan
    }
    setStartDate(value);
  };

  const handleEndDateChange = (value) => {
    if (isEndBeforeStart(startDate, value)) {
      toast.warning("Tanggal akhir tidak boleh lebih kecil dari tanggal awal.");
      return; // tolak perubahan
    }
    setEndDate(value);
  };

  const getRingkasanData = () => {
    if (reportData.loading || !reportData.allTransactions) {
      return {
        totalPendapatan: "...",
        totalPesanan: "...",
        nilaiRataRata: "...",
      };
    }
    const transactions = reportData.allTransactions; // Use all transactions for accurate summary

    // Filter only paid transactions for revenue calculations
    const paidTransactions = transactions.filter(
      (transaction) => transaction.payment_status === "paid"
    );
    const totalPendapatan = paidTransactions.reduce((sum, transaction) => {
      // Include both service price and delivery fee for accurate revenue calculation
      const servicePrice = parseFloat(
        transaction.total_amount || transaction.total_price || 0
      );
      const deliveryFee = parseFloat(transaction.delivery_fee || 0);
      return sum + servicePrice + deliveryFee;
    }, 0);

    const totalPesanan = paidTransactions.length; // Only count paid orders
    const nilaiRataRata = totalPesanan > 0 ? totalPendapatan / totalPesanan : 0;

    return {
      totalPendapatan: formatCurrency(totalPendapatan),
      totalPesanan: totalPesanan.toString(),
      nilaiRataRata: formatCurrency(nilaiRataRata),
    };
  };

  // Format currency for Indonesian Rupiah
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount || 0);
  }; // Format transaction data for display
  const formatTransactionData = (useAllData = false) => {
    const dataSource = useAllData
      ? reportData.allTransactions
      : reportData.transactions;
    if (!dataSource) return [];

    return dataSource.map((transaction) => {
      // Format date with consistent " - " separator and ":" for time
      // di dalam formatTransactionData
      const formatDateTime = (trx) => {
        return `${DT.dateOnly(
          trx?.pickup_date || trx?.created_at
        )} - ${DT.timeHHmmWIB(trx?.created_at || trx?.pickup_date)}`;
      };

      // === DT: Helper tanggal/waktu (WIB, konsisten dengan Pesanan.js) ===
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

        return { dateOnly, timeHHmmWIB };
      })();

      // Format services and notes for multiple items
      const formatServicesAndNotes = (transaction) => {
        // Check if transaction has items array (multiple items)
        if (
          transaction.items &&
          Array.isArray(transaction.items) &&
          transaction.items.length > 0
        ) {
          const services = transaction.items
            .map((item) => item.service_name || "Layanan")
            .join(", ");
          const notes = transaction.items
            .map((item) => item.special_notes || "")
            .filter((note) => note && note.trim())
            .join(", ");

          return {
            layanan: services,
            catatan: notes || "-",
          };
        } else {
          // Single item (backward compatibility)
          return {
            layanan:
              transaction.service_name ||
              transaction.service?.name ||
              "Layanan",
            catatan:
              transaction.special_notes ||
              transaction.notes ||
              transaction.note ||
              transaction.description ||
              transaction.special_instructions ||
              "-",
          };
        }
      };

      const { layanan, catatan } = formatServicesAndNotes(transaction);

      return {
        id: transaction.order_number || transaction.id,
        namaPelanggan:
          transaction.customer_name || transaction.user?.name || "Pelanggan",
        tanggalWaktu: formatDateTime(transaction),
        layanan: layanan,
        catatan: catatan,
        totalHarga: formatCurrency(
          parseFloat(transaction.total_amount || transaction.total_price || 0) +
            parseFloat(transaction.delivery_fee || 0)
        ),
        status: transaction.status || "pending",
      };
    });
  };
  const handleFilterChange = (filter) => {
    setActiveFilter(filter);

    // Reset pagination when filter changes
    setPagination((prev) => ({ ...prev, page: 1 }));

    // Set appropriate date ranges based on filter
    const today = new Date();
    let startDate, endDate;

    switch (filter) {
      case "Harian":
        // Today only
        startDate = today.toISOString().split("T")[0];
        endDate = today.toISOString().split("T")[0];
        break;
      case "Mingguan":
        // This week (Monday to Sunday)
        const currentDay = today.getDay(); // 0 = Sunday, 1 = Monday, etc.
        const mondayOffset = currentDay === 0 ? -6 : 1 - currentDay; // Adjust for Monday start

        const monday = new Date(today);
        monday.setDate(today.getDate() + mondayOffset);

        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);

        startDate = monday.toISOString().split("T")[0];
        endDate = sunday.toISOString().split("T")[0];
        break;
      case "Bulanan":
        // This month (first day to last day)
        const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
        const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);

        startDate = firstDay.toISOString().split("T")[0];
        endDate = lastDay.toISOString().split("T")[0];
        break;
      default:
        startDate = today.toISOString().split("T")[0];
        endDate = today.toISOString().split("T")[0];
    }

    setStartDate(startDate);
    setEndDate(endDate);
  };
  const handleExportLaporan = () => {
    console.log("Export laporan");
    // Use all transactions for export, not just current page
    const allTransactionsFormatted = formatTransactionData(true); // Pass flag for all data
    if (allTransactionsFormatted.length === 0) {
      toast.warning("Tidak ada data untuk diekspor");
      return;
    }

    // Create a simple number format for export (no currency symbols)
    const formatNumberForExport = (amount) => {
      const num = parseFloat(amount || 0);
      return num.toLocaleString("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      });
    }; // Get raw transaction data for export
    const dataSource = reportData.allTransactions;
    const cleanExportData = dataSource.map((transaction) => {
      // Format date with consistent " - " separator and ":" for time
      const formatDateTime = (dateString) => {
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
      };

      // Format services and notes for export (same logic as display)
      const formatServicesAndNotesForExport = (transaction) => {
        // Check if transaction has items array (multiple items)
        if (
          transaction.items &&
          Array.isArray(transaction.items) &&
          transaction.items.length > 0
        ) {
          const services = transaction.items
            .map((item) => item.service_name || "Layanan")
            .join(", ");
          const notes = transaction.items
            .map((item) => item.special_notes || "")
            .filter((note) => note && note.trim())
            .join("; ");

          return {
            layanan: services,
            catatan: notes || "-",
          };
        } else {
          // Single item (backward compatibility)
          return {
            layanan:
              transaction.service_name ||
              transaction.service?.name ||
              "Layanan",
            catatan:
              transaction.special_notes ||
              transaction.notes ||
              transaction.note ||
              transaction.description ||
              transaction.special_instructions ||
              "-",
          };
        }
      };

      const { layanan, catatan } = formatServicesAndNotesForExport(transaction);

      return {
        id: (transaction.order_number || transaction.id || "").toString(),
        namaPelanggan: (
          transaction.customer_name ||
          transaction.user?.name ||
          "Pelanggan"
        ).toString(),
        tanggalWaktu: formatDateTime(transaction),
        layanan: layanan.toString(),
        catatan: catatan.toString().replace(/,/g, ";"), // Replace commas to avoid CSV issues
        totalHarga: formatNumberForExport(
          parseFloat(transaction.total_amount || transaction.total_price || 0) +
            parseFloat(transaction.delivery_fee || 0)
        ),
      };
    });

    // Create CSV content with proper escaping
    const headers = [
      "ID Pesanan",
      "Nama Pelanggan",
      "Tanggal & Waktu",
      "Layanan",
      "Catatan",
      "Total Harga",
    ];

    // Escape fields that might contain commas or quotes
    const escapeCSVField = (field) => {
      const fieldStr = String(field || "");
      if (
        fieldStr.includes(",") ||
        fieldStr.includes('"') ||
        fieldStr.includes("\n")
      ) {
        return `"${fieldStr.replace(/"/g, '""')}"`;
      }
      return fieldStr;
    };

    const csvRows = cleanExportData.map((row) =>
      [
        escapeCSVField(row.id),
        escapeCSVField(row.namaPelanggan),
        escapeCSVField(row.tanggalWaktu),
        escapeCSVField(row.layanan),
        escapeCSVField(row.catatan),
        escapeCSVField(row.totalHarga),
      ].join(",")
    );

    const csvContent = [headers.join(","), ...csvRows].join("\n");

    // Use simple UTF-8 encoding without BOM to avoid character issues
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `laporan-${startDate}-${endDate}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const ringkasanData = getRingkasanData();
  const transaksiData = formatTransactionData();
  return (
    <div className="p-6 space-y-6">
      {/* Header */}

      {/* Loading State */}
      {reportData.loading && (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-gray-600">Memuat data laporan...</p>
          </div>
        </div>
      )}

      {/* Error State */}
      {reportData.error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-6">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg
                className="h-5 w-5 text-red-400"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">
                Error Memuat Data
              </h3>
              <div className="mt-2 text-sm text-red-700">
                <p>{reportData.error}</p>
              </div>
              <div className="mt-3">
                <button
                  onClick={fetchReportData}
                  className="bg-red-100 hover:bg-red-200 text-red-800 px-3 py-1 rounded text-sm font-medium transition-colors"
                >
                  Coba Lagi
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content (only show when not loading) */}
      {!reportData.loading && (
        <>
          {/* Bagian Filter Laporan */}
          <div className="bg-white p-4 rounded-lg shadow-sm space-y-4">
            <h2 className="text-xl font-semibold text-gray-900">
              Filter Laporan
            </h2>

            {/* Filter Tombol */}
            <div className="flex flex-col md:flex-row gap-4 items-start md:items-center">
              {" "}
              <div className="flex space-x-2">
                {filterOptions.map((filter) => (
                  <button
                    key={filter}
                    onClick={() => handleFilterChange(filter)}
                    className={`px-3 py-1 rounded transition-colors ${
                      activeFilter === filter
                        ? "bg-[#5856d6] text-white font-semibold"
                        : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>{" "}
              {/* Input Tanggal */}
              <div className="flex items-center gap-2 text-sm">
                <label className="text-gray-600">Dari:</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => handleStartDateChange(e.target.value)}
                  className="border border-gray-300 rounded px-2 py-1 text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
                />
                <span className="text-gray-600">ke</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => handleEndDateChange(e.target.value)}
                  className="border border-gray-300 rounded px-2 py-1 text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
                />
              </div>
              {/* Items per page selector */}
              <div className="flex items-center gap-2 text-sm">
                <label className="text-gray-600">Tampilkan:</label>
                <select
                  value={pagination.limit}
                  onChange={(e) => handleLimitChange(parseInt(e.target.value))}
                  className="border border-gray-300 rounded px-2 py-1 text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
                >
                  <option value="25">25 per halaman</option>
                  <option value="50">50 per halaman</option>
                  <option value="100">100 per halaman</option>
                  <option value="200">200 per halaman</option>
                </select>
              </div>
            </div>
          </div>{" "}
          {/* Bagian Ringkasan */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900">Ringkasan</h2>
              {reportData.error && (
                <span className="text-xs text-yellow-600 bg-yellow-100 px-2 py-1 rounded">
                  Data cadangan
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {" "}
              {/* Kartu Total Pendapatan */}
              <div className="bg-white rounded-lg shadow-lg p-6 border-l-4 border-green-500">
                <div className="flex items-center">
                  <div className="flex-1">
                    <p className="text-gray-600 text-sm font-medium">
                      Total Pendapatan
                    </p>
                    <p className="text-2xl font-bold text-gray-800">
                      {ringkasanData.totalPendapatan}
                    </p>
                  </div>
                  <div className="ml-4">
                    <DollarSign className="w-8 h-8 text-green-500" />
                  </div>
                </div>
              </div>
              {/* Kartu Total Pesanan */}
              <div className="bg-white rounded-lg shadow-lg p-6 border-l-4 border-blue-500">
                <div className="flex items-center">
                  <div className="flex-1">
                    <p className="text-gray-600 text-sm font-medium">
                      Total Pesanan
                    </p>
                    <p className="text-2xl font-bold text-gray-800">
                      {ringkasanData.totalPesanan}
                    </p>
                  </div>
                  <div className="ml-4">
                    <Package className="w-8 h-8 text-blue-500" />
                  </div>
                </div>
              </div>
              {/* Kartu Nilai Rata-rata Pesanan */}
              <div className="bg-white rounded-lg shadow-lg p-6 border-l-4 border-purple-500">
                <div className="flex items-center">
                  <div className="flex-1">
                    <p className="text-gray-600 text-sm font-medium">
                      Nilai Rata-rata Pesanan
                    </p>
                    <p className="text-2xl font-bold text-gray-800">
                      {ringkasanData.nilaiRataRata}
                    </p>
                  </div>
                  <div className="ml-4">
                    <TrendingUp className="w-8 h-8 text-purple-500" />
                  </div>
                </div>
              </div>
            </div>
          </div>
          {/* Bagian Detail Transaksi */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900">
                Detail Transaksi
              </h2>
              <button
                onClick={handleExportLaporan}
                disabled={transaksiData.length === 0}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                  transaksiData.length === 0
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                    : "bg-teal-600 text-white hover:bg-teal-700"
                }`}
              >
                <Download className="w-4 h-4" />
                <span>Export Laporan</span>
              </button>
            </div>

            <div className="bg-white rounded-lg shadow-md overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        ID Pesanan
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Nama Pelanggan
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Tanggal & Waktu Pesanan
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Layanan
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Catatan
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Total Harga
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {transaksiData.map((transaksi, index) => (
                      <tr
                        key={transaksi.id || index}
                        className="hover:bg-gray-50"
                      >
                        <td className="px-4 py-3 text-sm font-medium text-gray-900">
                          {transaksi.id}
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-gray-900">
                          {transaksi.namaPelanggan}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700">
                          {transaksi.tanggalWaktu}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700 font-medium">
                          <div
                            className="break-words"
                            title={transaksi.layanan}
                          >
                            {transaksi.layanan}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700 max-w-xs">
                          <div
                            className="break-words"
                            title={transaksi.catatan}
                          >
                            {transaksi.catatan}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm font-medium text-green-600">
                          {transaksi.totalHarga}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>{" "}
              {/* Jika tidak ada data */}
              {transaksiData.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <Package className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>Tidak ada data transaksi yang ditemukan</p>
                  <p className="text-sm">
                    Coba ubah filter periode atau rentang tanggal
                  </p>
                </div>
              )}
            </div>
          </div>
          {/* Pagination Controls */}
          {pagination.totalPages > 1 && (
            <div className="bg-white rounded-lg shadow-md p-4">
              <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                {/* Page Info */}
                <div className="text-sm text-gray-600">
                  Menampilkan {(pagination.page - 1) * pagination.limit + 1} -{" "}
                  {Math.min(
                    pagination.page * pagination.limit,
                    pagination.total
                  )}{" "}
                  dari {pagination.total} transaksi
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
                          onClick={() =>
                            handlePageChange(pagination.totalPages)
                          }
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
          <div className="flex flex-col md:flex-row justify-between items-center text-sm text-gray-600 bg-gray-50 p-4 rounded-lg gap-2">
            <div className="flex items-center gap-4">
              <p>
                Halaman {pagination.page} dari {pagination.totalPages}
              </p>
              <p>Total transaksi: {pagination.total}</p>
            </div>
            <p>
              Periode: {startDate} sampai {endDate}
            </p>
          </div>
        </>
      )}
    </div>
  );
};

export default Laporan;
