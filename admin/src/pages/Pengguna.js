import React, { useState, useEffect } from "react";
import { Search, Eye, EyeOff } from "lucide-react";
import apiClient from "../utils/apiClient";
import { toast, confirm as niceConfirm } from "../utils/niceAlert.js";

const Pengguna = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedPengguna, setSelectedPengguna] = useState(null);
  const [penggunaData, setPenggunaData] = useState([]);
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
    namaLengkap: "",
    email: "",
    nomorTelepon: "",
    alamat: "",
    password: "",
    confirmPassword: "",
  });

  // Password visibility states
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Fetch users from API
  useEffect(() => {
    fetchUsers();
  }, [pagination.page, pagination.limit]);

  // Handle search with debounce
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (pagination.page !== 1) {
        setPagination((prev) => ({ ...prev, page: 1 }));
      } else {
        fetchUsers();
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);

      // Prepare query parameters for pagination and filtering
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        search: searchTerm,
        role: "customer", // Only show customers
      };

      const response = await apiClient.getUsers(params);

      if (response.status === "success" && response.data) {
        const users = response.data.users || response.data;

        // Transform API data to match component structure (no need to filter role anymore)
        const transformedUsers = users.map((user) => ({
          id: user.id,
          namaLengkap: user.name,
          email: user.email,
          nomorTelepon: user.phone || "-",
          alamat: user.address || "-",
          role: user.role,
        }));
        setPenggunaData(transformedUsers);

        // Set pagination info
        const paginationData = response.data.pagination || {};
        setPagination((prev) => ({
          ...prev,
          total: paginationData.total || 0,
          totalPages: paginationData.totalPages || 0,
        }));
      } else {
        throw new Error("Failed to fetch users");
      }
    } catch (error) {
      console.error("Error fetching users:", error);
      setError("Gagal memuat data pengguna: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Data contoh pengguna (backup data - now replaced with API data)
  const dummyPenggunaData = [
    {
      id: "USR-001",
      namaLengkap: "Ahmad Fauzi",
      email: "ahmad.fauzi@email.com",
      nomorTelepon: "+62 812-3456-7890",
      alamat: "Jl. Merdeka No. 123, Jakarta Pusat",
    },
    {
      id: "USR-002",
      namaLengkap: "Siti Nurhaliza",
      email: "siti.nurhaliza@email.com",
      nomorTelepon: "+62 813-4567-8901",
      alamat: "Jl. Sudirman No. 45, Jakarta Selatan",
    },
    {
      id: "USR-003",
      namaLengkap: "Budi Santoso",
      email: "budi.santoso@email.com",
      nomorTelepon: "+62 814-5678-9012",
      alamat: "Jl. Gatot Subroto No. 67, Jakarta Barat",
    },
    {
      id: "USR-004",
      namaLengkap: "Rina Kartika",
      email: "rina.kartika@email.com",
      nomorTelepon: "+62 815-6789-0123",
      alamat: "Jl. Thamrin No. 89, Jakarta Pusat",
    },
    {
      id: "USR-005",
      namaLengkap: "Dedi Kurniawan",
      email: "dedi.kurniawan@email.com",
      nomorTelepon: "+62 816-7890-1234",
      alamat: "Jl. Kuningan No. 12, Jakarta Selatan",
    },
    {
      id: "USR-006",
      namaLengkap: "Maya Sari",
      email: "maya.sari@email.com",
      nomorTelepon: "+62 817-8901-2345",
      alamat: "Jl. Kemang No. 34, Jakarta Selatan",
    },
    {
      id: "USR-007",
      namaLengkap: "Rudi Hermawan",
      email: "rudi.hermawan@email.com",
      nomorTelepon: "+62 818-9012-3456",
      alamat: "Jl. Senayan No. 56, Jakarta Pusat",
    },
    {
      id: "USR-008",
      namaLengkap: "Dewi Lestari",
      email: "dewi.lestari@email.com",
      nomorTelepon: "+62 819-0123-4567",
      alamat: "Jl. Blok M No. 78, Jakarta Selatan",
    },
  ];

  // Filter pengguna berdasarkan pencarian (now handled by backend)
  const filteredPengguna = penggunaData; // Data already filtered from backend

  // Pagination handlers
  const handlePageChange = (newPage) => {
    setPagination((prev) => ({ ...prev, page: newPage }));
  };

  const handleLimitChange = (newLimit) => {
    setPagination((prev) => ({ ...prev, limit: newLimit, page: 1 }));
  };
  const handleEdit = (pengguna) => {
    setSelectedPengguna(pengguna);
    setFormData({
      namaLengkap: pengguna.namaLengkap,
      email: pengguna.email,
      nomorTelepon: pengguna.nomorTelepon,
      alamat: pengguna.alamat,
      password: "",
      confirmPassword: "",
    });
    setShowPassword(false);
    setShowEditModal(true);
  };
  const handleCloseEditModal = () => {
    setShowEditModal(false);
    setSelectedPengguna(null);
    setFormData({
      namaLengkap: "",
      email: "",
      nomorTelepon: "",
      alamat: "",
      password: "",
      confirmPassword: "",
    });
    setShowPassword(false);
  };
  const handleUpdatePengguna = async () => {
    // Validasi form
    if (!formData.namaLengkap || !formData.email) {
      toast.warning("Silakan lengkapi nama lengkap dan email!");
      return;
    }

    try {
      const updateData = {
        name: formData.namaLengkap,
        email: formData.email,
        phone: formData.nomorTelepon,
        address: formData.alamat,
        role: "customer",
      };

      // Only include password if it's provided
      if (formData.password.trim()) {
        updateData.password = formData.password;
      }

      const response = await apiClient.updateUser(
        selectedPengguna.id,
        updateData
      );

      if (response.status === "success") {
        toast.success(
          `Pengguna ${selectedPengguna.namaLengkap} berhasil diperbarui!`
        );
        handleCloseEditModal();
        fetchUsers(); // Refresh data
      } else {
        throw new Error(response.message || "Failed to update user");
      }
    } catch (error) {
      console.error("Failed to update user:", error);
      toast.error("Gagal memperbarui pengguna: " + error.message);
    }
  };

  const handleDelete = (pengguna) => {
    setSelectedPengguna(pengguna);
    setShowDeleteModal(true);
  };

  const handleCloseDeleteModal = () => {
    setShowDeleteModal(false);
    setSelectedPengguna(null);
  };

  const handleConfirmDelete = async () => {
    try {
      const response = await apiClient.deleteUser(selectedPengguna.id);

      if (response.status === "success") {
        toast.success(
          `Pengguna ${selectedPengguna.namaLengkap} berhasil dihapus!`
        );
        handleCloseDeleteModal();

        // Check if we need to go to previous page if this was the last item on current page
        if (filteredPengguna.length === 1 && pagination.page > 1) {
          setPagination((prev) => ({ ...prev, page: prev.page - 1 }));
        } else {
          fetchUsers(); // Refresh data
        }
      } else {
        throw new Error(response.message || "Failed to delete user");
      }
    } catch (error) {
      console.error("Failed to delete user:", error);
      toast.error("Gagal menghapus pengguna: " + error.message);
    }
  };
  const handleTambahPengguna = () => {
    setFormData({
      namaLengkap: "",
      email: "",
      nomorTelepon: "",
      alamat: "",
      password: "",
      confirmPassword: "",
    });
    setShowPassword(false);
    setShowConfirmPassword(false);
    setShowAddModal(true);
  };
  const handleCloseAddModal = () => {
    setShowAddModal(false);
    setFormData({
      namaLengkap: "",
      email: "",
      nomorTelepon: "",
      alamat: "",
      password: "",
      confirmPassword: "",
    });
    setShowPassword(false);
    setShowConfirmPassword(false);
  };
  const handleSavePengguna = async () => {
    // Validasi form
    if (!formData.namaLengkap || !formData.email || !formData.password) {
      toast.warning("Silakan lengkapi nama lengkap, email, dan password!");
      return;
    }

    // Validasi password confirmation
    if (formData.password !== formData.confirmPassword) {
      toast.warning("Password dan konfirmasi password tidak cocok!");
      return;
    }

    try {
      const userData = {
        name: formData.namaLengkap,
        email: formData.email,
        password: formData.password,
        phone: formData.nomorTelepon,
        address: formData.alamat,
        role: "customer",
      };

      const response = await apiClient.createUser(userData);

      if (response.status === "success") {
        toast.success("Pengguna berhasil ditambahkan!");
        handleCloseAddModal();
        fetchUsers(); // Refresh data and stay on current page
      } else {
        throw new Error(response.message || "Failed to create user");
      }
    } catch (error) {
      console.error("Failed to create user:", error);
      toast.error("Gagal menambahkan pengguna: " + error.message);
    }
  };
  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // Password visibility toggle functions
  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const toggleConfirmPasswordVisibility = () => {
    setShowConfirmPassword(!showConfirmPassword);
  };
  return (
    <div className="p-6 space-y-6">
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
            placeholder="Cari berdasarkan nama atau email"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
          />
        </div>

        {/* Tombol Tambah Pengguna */}
        <button
          onClick={handleTambahPengguna}
          className="bg-[#22939e] box-border rounded font-sans text-white text-sm focus:outline-none leading-tight font-bold px-4 py-2 hover:bg-[#1a7480] transition-colors whitespace-nowrap"
          disabled={loading}
        >
          Tambah Pengguna Baru
        </button>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="bg-white rounded-lg shadow-md p-8 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#22939e] mx-auto"></div>
          <p className="mt-2 text-gray-600">Memuat data pengguna...</p>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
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
              <p className="text-red-800">{error}</p>
            </div>
            <div className="ml-auto">
              <button
                onClick={() => fetchUsers()}
                className="bg-red-100 hover:bg-red-200 text-red-800 px-3 py-1 rounded text-sm"
              >
                Coba Lagi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tabel Pengguna */}
      {!loading && !error && (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    ID Pengguna
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Nama Lengkap
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Email
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Nomor Telepon
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Alamat
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Tindakan
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredPengguna.map((pengguna) => (
                  <tr key={pengguna.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">
                      {pengguna.id}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-gray-900">
                      {pengguna.namaLengkap}
                    </td>
                    <td className="px-4 py-3 text-sm text-blue-600">
                      {pengguna.email}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {pengguna.nomorTelepon}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700 max-w-xs">
                      {pengguna.alamat}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {/* Tombol Ubah */}
                        <button
                          onClick={() => handleEdit(pengguna)}
                          className="bg-[#007aff] rounded-[2.2px] w-12 h-5 text-white text-xs flex items-center justify-center hover:bg-[#0056d4] transition-colors"
                          title="Ubah"
                        >
                          Ubah
                        </button>

                        {/* Tombol Hapus */}
                        <button
                          onClick={() => handleDelete(pengguna)}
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
          {filteredPengguna.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <p>Tidak ada pengguna yang ditemukan</p>
            </div>
          )}
        </div>
      )}

      {/* Pagination Controls */}
      {pagination.totalPages > 1 && (
        <div className="bg-white rounded-lg shadow-md p-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            {/* Page Info */}
            <div className="text-sm text-gray-600">
              Menampilkan {(pagination.page - 1) * pagination.limit + 1} -{" "}
              {Math.min(pagination.page * pagination.limit, pagination.total)}{" "}
              dari {pagination.total} pengguna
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
      )}

      {/* Informasi Total */}
      <div className="flex flex-col md:flex-row justify-between items-center text-sm text-gray-600 gap-2">
        <div className="flex items-center gap-4">
          <p>
            Halaman {pagination.page} dari {pagination.totalPages}
          </p>
          <p>Total pengguna: {pagination.total}</p>
        </div>
        {searchTerm && (
          <p className="text-[#22939e] font-medium">
            Pencarian aktif: "{searchTerm}"
          </p>
        )}
      </div>

      {/* Modal Konfirmasi Hapus Pengguna */}
      {showDeleteModal && selectedPengguna && (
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
              Apakah Anda yakin ingin menghapus pengguna ini?
            </h2>

            {/* Deskripsi */}
            <p className="text-center text-gray-600 mb-6">
              Tindakan ini tidak dapat dibatalkan. Pengguna{" "}
              <span className="font-semibold">
                {selectedPengguna.namaLengkap}
              </span>{" "}
              akan dihapus secara permanen.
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
                Hapus Pengguna
              </button>{" "}
            </div>
          </div>
        </div>
      )}

      {/* Modal Tambah Pengguna */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-md p-6 w-full max-w-lg mx-4">
            {/* Header Modal */}
            <h2 className="text-2xl font-bold mb-4 text-gray-900">
              Tambah Pengguna
            </h2>

            {/* Konten Modal (Form Input) */}
            <div className="space-y-4">
              {/* Input Nama Lengkap */}
              <input
                type="text"
                placeholder="Nama Lengkap"
                value={formData.namaLengkap}
                onChange={(e) =>
                  handleInputChange("namaLengkap", e.target.value)
                }
                className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {/* Input Email */}
              <input
                type="email"
                placeholder="Email"
                value={formData.email}
                onChange={(e) => handleInputChange("email", e.target.value)}
                className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />{" "}
              {/* Input Nomor Telepon */}
              <input
                type="text"
                placeholder="Nomor Telepon (contoh: 081234567890)"
                value={formData.nomorTelepon}
                onChange={(e) =>
                  handleInputChange("nomorTelepon", e.target.value)
                }
                className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {/* Input Alamat */}
              <textarea
                placeholder="Alamat"
                value={formData.alamat}
                onChange={(e) => handleInputChange("alamat", e.target.value)}
                rows={3}
                className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />{" "}
              {/* Input Password */}
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Password (minimal 6 karakter)"
                  value={formData.password}
                  onChange={(e) =>
                    handleInputChange("password", e.target.value)
                  }
                  className="block w-full p-3 pr-12 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={togglePasswordVisibility}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              {/* Input Confirm Password */}
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Konfirmasi Password"
                  value={formData.confirmPassword}
                  onChange={(e) =>
                    handleInputChange("confirmPassword", e.target.value)
                  }
                  className="block w-full p-3 pr-12 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={toggleConfirmPasswordVisibility}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showConfirmPassword ? (
                    <EyeOff size={20} />
                  ) : (
                    <Eye size={20} />
                  )}
                </button>
              </div>
            </div>

            {/* Footer Modal (Tombol Aksi) */}
            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={handleCloseAddModal}
                className="bg-[#ff3b30] text-white rounded px-4 py-2 font-bold hover:bg-[#e6342a] transition-colors"
              >
                Batal
              </button>
              <button
                onClick={handleSavePengguna}
                className="bg-[#22939e] text-white rounded px-4 py-2 font-bold hover:bg-[#1a7480] transition-colors"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Edit Pengguna */}
      {showEditModal && selectedPengguna && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-md p-6 w-full max-w-lg mx-4">
            {/* Header Modal */}
            <h2 className="text-2xl font-bold mb-4 text-gray-900">
              Edit Pengguna
            </h2>

            {/* Konten Modal (Form Input) */}
            <div className="space-y-4">
              {/* Input Nama Lengkap */}
              <input
                type="text"
                placeholder="Nama Lengkap"
                value={formData.namaLengkap}
                onChange={(e) =>
                  handleInputChange("namaLengkap", e.target.value)
                }
                className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {/* Input Email */}
              <input
                type="email"
                placeholder="Email"
                value={formData.email}
                onChange={(e) => handleInputChange("email", e.target.value)}
                className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {/* Input Nomor Telepon */}
              <input
                type="text"
                placeholder="Nomor Telepon (contoh: +62 812-3456-7890)"
                value={formData.nomorTelepon}
                onChange={(e) =>
                  handleInputChange("nomorTelepon", e.target.value)
                }
                className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />{" "}
              {/* Input Alamat */}
              <textarea
                placeholder="Alamat"
                value={formData.alamat}
                onChange={(e) => handleInputChange("alamat", e.target.value)}
                rows={3}
                className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />{" "}
              {/* Input Password (Opsional untuk update) */}
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Kata sandi baru "
                  value={formData.password}
                  onChange={(e) =>
                    handleInputChange("password", e.target.value)
                  }
                  className="block w-full p-3 pr-12 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={togglePasswordVisibility}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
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
                onClick={handleUpdatePengguna}
                className="bg-[#22939e] text-white rounded px-4 py-2 font-bold hover:bg-[#1a7480] transition-colors"
              >
                Perbarui
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Pengguna;
