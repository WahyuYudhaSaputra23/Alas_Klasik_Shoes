import React, { useState, useRef, useEffect } from "react";
import { Search, Edit, Trash2, Loader2 } from "lucide-react";
import apiClient from "../utils/apiClient.js";
import { useAuth } from "../utils/authContext.js";
import { toast, confirm as niceConfirm } from "../utils/niceAlert.js";

const Layanan = () => {
  const { isAuthenticated } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedLayanan, setSelectedLayanan] = useState(null);
  const [layananData, setLayananData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Pagination state
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    duration: "",
  });
  const [selectedFile, setSelectedFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const normalize = (s) => (s || "").toLowerCase().replace(/\s+/g, " ").trim();
  const isDuplicateName = (name, excludeId = null) => {
    const target = normalize(name);
    return layananData.some(
      (item) => normalize(item.name) === target && item.id !== excludeId
    );
  };
  const fileInputRef = useRef(null);

  // Load services on component mount and when pagination changes
  useEffect(() => {
    if (isAuthenticated) {
      fetchServices();
    }
  }, [isAuthenticated, pagination.page, pagination.limit]);

  // Handle search with debounce
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (pagination.page !== 1) {
        setPagination((prev) => ({ ...prev, page: 1 }));
      } else {
        fetchServices();
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchTerm]);
  const fetchServices = async () => {
    try {
      setLoading(true);
      setError(null);

      // Prepare query parameters for pagination and filtering
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        search: searchTerm,
        active_only: false, // Show all services for admin
      };

      const response = await apiClient.getServices(params);

      if (response.status === "success" && response.data) {
        const services = response.data.services || [];
        const paginationData = response.data.pagination || {};

        services.forEach((service) => {});

        setLayananData(services);
        setPagination((prev) => ({
          ...prev,
          total: paginationData.total || 0,
          totalPages: paginationData.totalPages || 0,
        }));
      } else {
        throw new Error("Failed to fetch services");
      }
    } catch (error) {
      console.error("Failed to fetch services:", error);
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

  const formatDuration = (minutes) => {
    if (!minutes) return "-";
    if (minutes < 60) return `${minutes} Hari`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)} jam`;
    return `${Math.floor(minutes / 1440)} hari`;
  };
  // Filter layanan berdasarkan pencarian (now handled by backend)
  const filteredLayanan = layananData; // Data already filtered from backend

  // Pagination handlers
  const handlePageChange = (newPage) => {
    setPagination((prev) => ({ ...prev, page: newPage }));
  };

  const handleLimitChange = (newLimit) => {
    setPagination((prev) => ({ ...prev, limit: newLimit, page: 1 }));
  };
  const handleEdit = (layanan) => {
    setSelectedLayanan(layanan);
    setFormData({
      name: layanan.name,
      description: layanan.description,
      price: layanan.price.toString(),
      duration: layanan.duration ? layanan.duration.toString() : "",
    });
    // Set existing image as preview if available
    if (layanan.image) {
      setImagePreview(layanan.image);
    } else {
      setImagePreview(null);
    }
    setSelectedFile(null);
    setShowEditModal(true);
  };
  const handleCloseEditModal = () => {
    setShowEditModal(false);
    setSelectedLayanan(null);
    setFormData({
      name: "",
      description: "",
      price: "",
      duration: "",
    });
    clearImageSelection();
  };
  const handleUpdateLayanan = async () => {
    // Validasi form
    if (!formData.name || !formData.description || !formData.price) {
      toast.warning("Silakan lengkapi field yang wajib diisi!");
      return;
    }
    // --- Tambahan: Cek nama layanan duplikat saat EDIT ---
    if (isDuplicateName(formData.name, selectedLayanan?.id)) {
      toast.warning("Nama layanan sudah ada. Silakan gunakan nama lain.");
      return;
    }
    try {
      const updateData = {
        name: formData.name,
        description: formData.description,
        price: parseFloat(formData.price),
        duration: formData.duration ? parseInt(formData.duration) : null,
        category: "general", // Default category since we removed category selection
      };

      // Pass the selected file if available
      const response = await apiClient.updateService(
        selectedLayanan.id,
        updateData,
        selectedFile
      );

      if (response.status === "success") {
        toast.success(`Layanan ${selectedLayanan.name} berhasil diperbarui!`);
        handleCloseEditModal();
        fetchServices(); // Refresh data
      } else {
        throw new Error(response.message || "Failed to update service");
      }
    } catch (error) {
      console.error("Failed to update service:", error);
      toast.error("Gagal memperbarui layanan: " + error.message);
    }
  };
  const handleDelete = (layanan) => {
    setSelectedLayanan(layanan);
    setShowDeleteModal(true);
  };

  const handleCloseDeleteModal = () => {
    setShowDeleteModal(false);
    setSelectedLayanan(null);
  };
  const handleConfirmDelete = async () => {
    try {
      const response = await apiClient.deleteService(selectedLayanan.id);

      if (response.status === "success") {
        toast.success(`Layanan ${selectedLayanan.name} berhasil dihapus!`);
        handleCloseDeleteModal();

        // If current page has no data after deletion, go to previous page
        if (filteredLayanan.length === 1 && pagination.page > 1) {
          setPagination((prev) => ({ ...prev, page: prev.page - 1 }));
        } else {
          fetchServices(); // Refresh data
        }
      } else {
        throw new Error(response.message || "Failed to delete service");
      }
    } catch (error) {
      console.error("Failed to delete service:", error);
      toast.error("Gagal menghapus layanan: " + error.message);
    }
  };
  const handleTambahLayanan = () => {
    setShowModal(true);
  };
  const handleCloseModal = () => {
    setShowModal(false);
    setFormData({
      name: "",
      description: "",
      price: "",
      duration: "",
    });
    clearImageSelection();
  };
  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedFile(file);

      // Create preview URL
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const clearImageSelection = () => {
    setSelectedFile(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };
  const handleSaveLayanan = async () => {
    // Validasi form
    if (!formData.name || !formData.description || !formData.price) {
      toast.warning("Silakan lengkapi field yang wajib diisi!");
      return;
    }
    // --- Tambahan: Cek nama layanan duplikat saat TAMBAH ---
    if (isDuplicateName(formData.name)) {
      toast.warning("Nama layanan sudah ada. Silakan gunakan nama lain.");
      return;
    }
    try {
      const serviceData = {
        name: formData.name,
        description: formData.description,
        price: parseFloat(formData.price),
        duration: formData.duration ? parseInt(formData.duration) : null,
        category: "general", // Default category since we removed category selection
        is_active: true,
      };

      console.log("Creating service with data:", serviceData);
      console.log("Selected file:", selectedFile);

      // Pass the selected file if available
      const response = await apiClient.createService(serviceData, selectedFile);

      if (response.status === "success") {
        toast.success("Layanan berhasil ditambahkan!");
        handleCloseModal();
        fetchServices(); // Refresh data
      } else {
        throw new Error(response.message || "Failed to create service");
      }
    } catch (error) {
      console.error("Failed to create service:", error);
      toast.error("Gagal menambahkan layanan: " + error.message);
    }
  };
  return (
    <div className="p-6 space-y-6">
      {/* Loading state */}
      {loading && (
        <div className="flex justify-center items-center py-8">
          <Loader2 className="animate-spin mr-2" size={24} />
          <span>Memuat data layanan...</span>
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-600">Error: {error}</p>
          <button
            onClick={fetchServices}
            className="mt-2 bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 transition-colors"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {!loading && !error && (
        <>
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
                placeholder="Cari Layanan..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              />
            </div>{" "}
            {/* Filter dan Aksi */}
            <div className="flex items-center gap-4">
              {/* Tombol Tambah Layanan */}
              <button
                onClick={handleTambahLayanan}
                className="bg-[#22939e] box-border rounded font-sans text-white text-sm focus:outline-none leading-tight font-bold px-4 py-2 hover:bg-[#1a7480] transition-colors whitespace-nowrap"
              >
                Tambah Layanan Baru
              </button>
            </div>
          </div>
          {/* Tabel Layanan */}
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                {" "}
                <thead className="bg-gray-100">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      ID Layanan
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Nama Layanan
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Deskripsi
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Harga
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Perkiraan Waktu
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Gambar
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                      Tindakan
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {" "}
                  {filteredLayanan.map((layanan) => (
                    <tr key={layanan.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">
                        SRV-{String(layanan.id).padStart(3, "0")}
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-gray-900">
                        {layanan.name}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700 max-w-xs">
                        {layanan.description}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-green-600">
                        {formatCurrency(layanan.price)}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">
                        {formatDuration(layanan.duration)}
                      </td>{" "}
                      <td className="px-4 py-3 text-sm text-gray-700">
                        {layanan.image ? (
                          <div className="relative">
                            <img
                              src={layanan.image}
                              alt={layanan.name}
                              className="w-12 h-12 object-cover rounded-lg"
                              onError={(e) => {
                                console.log(
                                  "Image failed to load:",
                                  layanan.image
                                );
                                e.target.style.display = "none";
                                e.target.nextElementSibling.style.display =
                                  "flex";
                              }}
                              onLoad={() => {}}
                            />
                            <div
                              className="w-12 h-12 bg-gray-200 rounded-lg flex items-center justify-center text-xs text-gray-500"
                              style={{ display: "none" }}
                            >
                              No Image
                            </div>
                          </div>
                        ) : (
                          <div className="w-12 h-12 bg-gray-200 rounded-lg flex items-center justify-center text-xs text-gray-500">
                            No Image
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {/* Tombol Ubah */}
                          <button
                            onClick={() => handleEdit(layanan)}
                            className="bg-[#007aff] rounded-[2.2px] w-12 h-5 text-white text-xs flex items-center justify-center hover:bg-[#0056d4] transition-colors"
                            title="Ubah"
                          >
                            Ubah
                          </button>

                          {/* Tombol Hapus */}
                          <button
                            onClick={() => handleDelete(layanan)}
                            className="bg-[#ff3b30] rounded-[2.2px] w-12 h-5 text-white text-xs flex items-center justify-center hover:bg-[#e6342a] transition-colors"
                            title="Hapus"
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>{" "}
            {/* Jika tidak ada data */}
            {filteredLayanan.length === 0 && !loading && (
              <div className="text-center py-8 text-gray-500">
                <p>Tidak ada layanan yang ditemukan</p>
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
                  {Math.min(
                    pagination.page * pagination.limit,
                    pagination.total
                  )}{" "}
                  dari {pagination.total} layanan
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
          <div className="flex flex-col md:flex-row justify-between items-center text-sm text-gray-600 gap-2">
            <div className="flex items-center gap-4">
              <p>
                Halaman {pagination.page} dari {pagination.totalPages}
              </p>
              <p>Total layanan: {pagination.total}</p>
            </div>
            {searchTerm && (
              <p className="text-[#22939e] font-medium">
                Pencarian aktif: "{searchTerm}"
              </p>
            )}
          </div>
          {/* Modal Konfirmasi Hapus Layanan */}
          {showDeleteModal && selectedLayanan && (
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
                  Apakah Anda yakin ingin menghapus layanan ini?
                </h2>{" "}
                {/* Deskripsi */}
                <p className="text-center text-gray-600 mb-6">
                  Tindakan ini tidak dapat dibatalkan. Layanan{" "}
                  <span className="font-semibold">{selectedLayanan.name}</span>{" "}
                  akan dihapus secara permanen.Pesanan yang sudah ada dan
                  menggunakan layanan ini akan tetap tidak berubah.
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
                    Hapus Layanan
                  </button>
                </div>
              </div>
            </div>
          )}
          {/* Modal Edit Layanan */}
          {showEditModal && selectedLayanan && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg shadow-md p-6 w-full max-w-lg mx-4">
                {/* Header Modal */}
                <h2 className="text-2xl font-bold mb-4 text-gray-900">
                  Edit Layanan
                </h2>
                {/* Konten Modal (Form Input) */}
                <div className="space-y-4">
                  {/* Input Nama Layanan */}
                  <input
                    type="text"
                    placeholder="Nama Layanan *"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData((v) => ({ ...v, name: e.target.value }))
                    }
                    onBlur={(e) =>
                      setFormData((v) => ({
                        ...v,
                        name: normalize(e.target.value),
                      }))
                    }
                    className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {/* Input Deskripsi */}
                  <textarea
                    placeholder="Deskripsi *"
                    value={formData.description}
                    onChange={(e) =>
                      handleInputChange("description", e.target.value)
                    }
                    rows={3}
                    className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  />
                  {/* Input Harga */}
                  <input
                    type="number"
                    placeholder="Harga (contoh: 15000) *"
                    value={formData.price}
                    onChange={(e) => handleInputChange("price", e.target.value)}
                    className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />{" "}
                  {/* Input Durasi */}
                  <input
                    type="number"
                    placeholder="Durasi dalam hari (contoh: 1)"
                    value={formData.duration}
                    onChange={(e) =>
                      handleInputChange("duration", e.target.value)
                    }
                    className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {/* Input Gambar */}
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">
                      Gambar Layanan (opsional)
                    </label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileSelect}
                      className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    {imagePreview && (
                      <div className="mt-2 flex items-center gap-2">
                        <img
                          src={imagePreview}
                          alt="Preview"
                          className="w-20 h-20 object-cover rounded-lg border"
                        />
                        <button
                          type="button"
                          onClick={clearImageSelection}
                          className="bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                        >
                          ×
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="text-sm text-gray-500">* Field wajib diisi</p>
                </div>

                {/* Footer Modal (Tombol Aksi) */}
                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    onClick={handleCloseEditModal}
                    className="bg-[#ff3b30] text-white rounded px-4 py-2 font-bold hover:bg-[#e6342a] transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    onClick={handleUpdateLayanan}
                    className="bg-[#22939e] text-white rounded px-4 py-2 font-bold hover:bg-[#1a7480] transition-colors"
                  >
                    Perbarui
                  </button>
                </div>
              </div>
            </div>
          )}
          {/* Modal Tambah Layanan */}
          {showModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-[#ffffff] rounded-lg shadow-md p-6 w-full max-w-lg mx-4">
                {/* Header Modal */}
                <h2 className="text-2xl font-bold mb-4 text-gray-900">
                  Tambah Layanan
                </h2>
                {/* Konten Modal (Form Input) */}
                <div className="space-y-4">
                  {/* Input Nama Layanan */}
                  <input
                    type="text"
                    placeholder="Nama Layanan *"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData((v) => ({ ...v, name: e.target.value }))
                    }
                    onBlur={(e) =>
                      setFormData((v) => ({
                        ...v,
                        name: normalize(e.target.value),
                      }))
                    }
                    className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {/* Input Deskripsi */}
                  <textarea
                    placeholder="Deskripsi *"
                    value={formData.description}
                    onChange={(e) =>
                      handleInputChange("description", e.target.value)
                    }
                    rows={3}
                    className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  />
                  {/* Input Harga */}
                  <input
                    type="number"
                    placeholder="Harga (contoh: 15000) *"
                    value={formData.price}
                    onChange={(e) => handleInputChange("price", e.target.value)}
                    className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />{" "}
                  {/* Input Durasi */}
                  <input
                    type="number"
                    placeholder="Durasi dalam hari (contoh: 1)"
                    value={formData.duration}
                    onChange={(e) =>
                      handleInputChange("duration", e.target.value)
                    }
                    className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {/* Input Gambar */}
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">
                      Gambar Layanan (opsional)
                    </label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileSelect}
                      className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />{" "}
                    {imagePreview && (
                      <div className="mt-2 flex items-center gap-2">
                        <img
                          src={imagePreview}
                          alt="Preview"
                          className="w-20 h-20 object-cover rounded-lg border"
                        />
                        <button
                          type="button"
                          onClick={clearImageSelection}
                          className="bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                        >
                          ×
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="text-sm text-gray-500">* Field wajib diisi</p>
                </div>
                {/* Footer Modal (Tombol Aksi) */}
                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    onClick={handleCloseModal}
                    className="bg-[#ff3b30] text-white rounded px-4 py-2 font-bold hover:bg-[#e6342a] transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    onClick={handleSaveLayanan}
                    className="bg-[#22939e] text-white rounded px-4 py-2 font-bold hover:bg-[#1a7480] transition-colors"
                  >
                    Simpan
                  </button>
                </div>{" "}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Layanan;
