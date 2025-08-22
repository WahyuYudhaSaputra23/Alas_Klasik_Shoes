import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Trash2, Loader2, Plus, Minus, X, MapPin } from "lucide-react";
import apiClient from "../utils/apiClient.js";
import { useAuth } from "../utils/authContext.js";
import { toast, confirm as niceConfirm } from "../utils/niceAlert.js";

const TambahPesanan = () => {
  const navigate = useNavigate();
  // Auth context
  const { isAuthenticated } = useAuth();

  // API State
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // State untuk form data
  const [formData, setFormData] = useState({
    // Informasi Pelanggan
    namaLengkap: "",
    nomorTelepon: "",
    alamatLengkap: "",
    waktuPenjemputan: "",
    tanggalPesanan: new Date().toISOString().split("T")[0],
    penjemputanAntarJemput: 0, // Changed from ongkosKirim to counter-based system

    // Detail Sepatu & Layanan (untuk item baru)
    jenisLayanan: "",
    jenisParfum: "",
    catatan: "",

    // Metode Pembayaran
    waktuPembayaran: "", // 'sebelum' or 'sesudah'
    statusPembayaran: "belum_bayar",
    metodePembayaran: "",
    buktiPembayaran: null,
  });

  // State untuk daftar item pesanan
  const [itemPesanan, setItemPesanan] = useState([]);
  const [itemCounter, setItemCounter] = useState(1);
  const [showModal, setShowModal] = useState(false); // Added modal state

  // Ref untuk file input
  const fileInputRef = useRef(null);

  // Load services on component mount
  useEffect(() => {
    if (isAuthenticated) {
      fetchServices();
    }
  }, [isAuthenticated]);
  const fetchServices = async () => {
    try {
      setLoading(true);
      // Fetch active services only with no pagination limit
      const response = await apiClient.getServices({
        active_only: true,
        limit: 100,
      });
      if (response.status === "success" && response.data) {
        setServices(response.data.services || []);
      }
    } catch (error) {
      setError("Gagal memuat layanan");
    } finally {
      setLoading(false);
    }
  };
  // Data layanan dari API atau fallback dummy data
  const jenisLayananOptions =
    services.length > 0
      ? services
          .filter((service) => service.is_active)
          .map((service) => ({
            id: service.id,
            name: service.name,
            price: service.price,
            category: service.category,
            description: service.description,
          }))
      : [
          { id: 1, name: "Deep Clean", price: 15000, category: "cleaning" },
          { id: 2, name: "Hard Clean", price: 20000, category: "cleaning" },
          {
            id: 3,
            name: "Treatment Suede",
            price: 25000,
            category: "cleaning",
          },
          {
            id: 4,
            name: "Fast Clean/Laser",
            price: 30000,
            category: "cleaning",
          },
          { id: 5, name: "One Day", price: 35000, category: "cleaning" },
          { id: 6, name: "Express", price: 40000, category: "cleaning" },
        ];

  const jenisParfumOptions = [
    "Vanila",
    "Lime Lemon",
    "Bubblegum",
    "Black Coffe",
    "Apel",
    "No Parfum",
  ];
  const waktuPenjemputanOptions = [
    "10:00 - 12:00",
    "14:00 - 16:00",
    "18:00 - 20:00",
  ];

  // Removed ongkosKirimOptions as we're using counter-based system now

  const statusPembayaranOptions = [
    "Menunggu Verifikasi",
    "Sudah Dibayar",
    "Belum Dibayar",
  ];

  const metodePembayaranOptions = ["Cash", "QRIS"];

  // Handler functions
  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setFormData((prev) => ({
      ...prev,
      buktiPembayaran: file,
    }));
  };

  const handleFileButtonClick = () => {
    fileInputRef.current?.click();
  };

  const handleTambahkanSepatu = () => {
    if (!formData.jenisLayanan || !formData.jenisParfum) {
      toast.warning("Silakan pilih jenis layanan dan parfum!");
      return;
    }

    const newItem = {
      id: itemCounter,
      jenisLayanan: formData.jenisLayanan,
      jenisParfum: formData.jenisParfum,
      catatan: formData.catatan || "Tidak ada catatan",
    };

    setItemPesanan((prev) => [...prev, newItem]);
    setItemCounter((prev) => prev + 1);

    // Reset form detail sepatu
    setFormData((prev) => ({
      ...prev,
      jenisLayanan: "",
      jenisParfum: "",
      catatan: "",
    }));

    toast.success("Item berhasil ditambahkan ke pesanan!");
  };

  const validateMetodePembayaran = (metode) => {
    if (!metode || metode === "") {
      toast.warning("Silakan pilih metode pembayaran!");
      return false;
    }
    return true;
  };

  const handleHapusItem = (itemId) => {
    setItemPesanan((prev) => prev.filter((item) => item.id !== itemId));
  };
  const handleSimpan = async () => {
    // Validasi form
    if (
      !formData.namaLengkap ||
      !formData.nomorTelepon ||
      !formData.alamatLengkap
    ) {
      toast.warning("Silakan lengkapi informasi pelanggan!");
      return;
    }

    if (!formData.tanggalPesanan || !formData.waktuPenjemputan) {
      toast.warning("Silakan pilih tanggal dan waktu penjemputan!");
      return;
    }

    if (itemPesanan.length === 0) {
      toast.warning("Silakan tambahkan minimal satu item pesanan!");
      return;
    }

    if (!validateMetodePembayaran(formData.metodePembayaran)) return;

    try {
      setSubmitting(true);
      setError(null); // Calculate total amount from all items
      const totalAmount = itemPesanan.reduce((sum, item) => {
        const service = jenisLayananOptions.find(
          (s) => s.id.toString() === item.jenisLayanan.toString()
        );
        return sum + (service?.price || 0);
      }, 0);

      // Parse delivery fee based on counter system
      const deliveryFee = formData.penjemputanAntarJemput * 5000; // 5000 per unit

      // Prepare items array for API
      const items = itemPesanan.map((item) => ({
        service_id: parseInt(item.jenisLayanan),
        perfume_type: item.jenisParfum,
        special_notes:
          item.catatan && item.catatan !== "Tidak ada catatan"
            ? item.catatan
            : null,
      }));

      // Prepare order data for API
      const orderData = {
        customer_name: formData.namaLengkap,
        customer_phone: formData.nomorTelepon,
        customer_address: formData.alamatLengkap,
        delivery_fee: deliveryFee,
        payment_method: formData.metodePembayaran || "cash",
        payment_status:
          formData.waktuPembayaran === "sebelum" ? "paid" : "unpaid",
        items: items, // Send multiple items
        pickup_date: (() => {
          if (!formData.waktuPenjemputan || !formData.tanggalPesanan) {
            return null;
          }

          try {
            const timeStart = formData.waktuPenjemputan.split(" - ")[0];
            const dateStr = `${formData.tanggalPesanan}T${timeStart}:00`;

            // Validate the date format
            const date = new Date(dateStr);
            if (isNaN(date.getTime())) {
              return null;
            }

            return dateStr;
          } catch (err) {
            return null;
          }
        })(),
        status: "pending",
      };

      // Create order with file upload if payment proof exists
      let response;
      if (formData.buktiPembayaran) {
        // Use FormData for file upload
        const formDataWithFile = new FormData();
        // Append all order data
        Object.keys(orderData).forEach((key) => {
          if (orderData[key] !== null && orderData[key] !== undefined) {
            if (key === "items") {
              // Handle items array specially
              formDataWithFile.append("items", JSON.stringify(orderData[key]));
            } else {
              formDataWithFile.append(key, orderData[key]);
            }
          }
        });

        // Append the file
        formDataWithFile.append("payment_proof", formData.buktiPembayaran);

        response = await apiClient.createOrderWithFile(formDataWithFile);
      } else {
        response = await apiClient.createOrder(orderData);
      }

      if (response.status === "success") {
        const orderNo =
          response?.data?.order?.order_number ??
          response?.data?.order_number ??
          "-";
        toast.success(
          `Pesanan berhasil dibuat! Dengan Nomor Pesanan: ${orderNo}`,
          { duration: 4500 }
        );

        setFormData({
          namaLengkap: "",
          nomorTelepon: "",
          alamatLengkap: "",
          waktuPenjemputan: "",
          tanggalPesanan: new Date().toISOString().split("T")[0],
          penjemputanAntarJemput: 0,
          jenisLayanan: "",
          jenisParfum: "",
          catatan: "",
          waktuPembayaran: "",
          statusPembayaran: "belum_bayar",
          metodePembayaran: "",
          buktiPembayaran: null,
        });
        setItemPesanan([]);
        setItemCounter(1);

        // Navigate back
        navigate("/pesanan");
      } else {
        throw new Error(response.message || "Gagal menambahkan pesanan");
      }
    } catch (error) {
      setError(error.message);
      toast.error("Gagal menambahkan pesanan: " + error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleBatal = () => {
    navigate("/pesanan");
  }; // Hitung total biaya berdasarkan layanan yang dipilih
  const calculateTotal = () => {
    const jumlahJasa = itemPesanan.reduce((sum, item) => {
      const service = jenisLayananOptions.find(
        (s) => s.id.toString() === item.jenisLayanan.toString()
      );
      return sum + (service?.price || 0);
    }, 0);

    const ongkosKirimValue = formData.penjemputanAntarJemput * 5000; // 5000 per unit
    const total = jumlahJasa + ongkosKirimValue;

    return {
      jumlahJasa: jumlahJasa.toLocaleString("id-ID"),
      ongkosKirim: ongkosKirimValue.toLocaleString("id-ID"),
      total: total.toLocaleString("id-ID"),
    };
  };

  const totals = calculateTotal();

  return (
    <div className="p-6 space-y-6">
      {/* Header */}

      {/* Konten Utama */}
      <div className="bg-white rounded-lg shadow-md p-6 space-y-8">
        {/* 1. Informasi Pelanggan */}
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Informasi Pelanggan
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="Nama Lengkap"
              value={formData.namaLengkap}
              onChange={(e) => handleInputChange("namaLengkap", e.target.value)}
              className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="tel"
              placeholder="Nomor Telepon"
              value={formData.nomorTelepon}
              onChange={(e) =>
                handleInputChange("nomorTelepon", e.target.value)
              }
              className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="text"
              placeholder="Alamat Lengkap"
              value={formData.alamatLengkap}
              onChange={(e) =>
                handleInputChange("alamatLengkap", e.target.value)
              }
              className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />{" "}
            <select
              value={formData.waktuPenjemputan}
              onChange={(e) =>
                handleInputChange("waktuPenjemputan", e.target.value)
              }
              className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Pilih Waktu Penjemputan</option>
              {waktuPenjemputanOptions.map((option, index) => (
                <option key={index} value={option}>
                  {option}
                </option>
              ))}{" "}
            </select>
            <div className="md:col-span-2">
              <input
                type="date"
                placeholder="DD/MM/YYYY"
                value={formData.tanggalPesanan}
                onChange={(e) =>
                  handleInputChange("tanggalPesanan", e.target.value)
                }
                className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Biaya Antar-Jemput
              </label>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() =>
                    setFormData((prev) => ({
                      ...prev,
                      penjemputanAntarJemput: Math.max(
                        0,
                        prev.penjemputanAntarJemput - 1
                      ),
                    }))
                  }
                  className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="text-lg font-medium">
                  {formData.penjemputanAntarJemput}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setFormData((prev) => ({
                      ...prev,
                      penjemputanAntarJemput: prev.penjemputanAntarJemput + 1,
                    }))
                  }
                  className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(true)}
                className="mt-4 bg-[#22939e] text-white px-6 py-2 rounded-lg hover:bg-[#1a7480] transition-colors cursor-pointer"
              >
                Klik Disini
              </button>
            </div>
          </div>
        </div>{" "}
        {/* 2. Detail Sepatu & Layanan */}
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Detail Sepatu & Layanan
          </h2>

          {/* Error display */}
          {error && (
            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-md">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {" "}
              <select
                value={formData.jenisLayanan}
                onChange={(e) =>
                  handleInputChange("jenisLayanan", e.target.value)
                }
                className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={loading}
              >
                <option value="">
                  {loading ? "Memuat layanan..." : "Pilih Jenis Layanan"}
                </option>{" "}
                {jenisLayananOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name} -{" "}
                    {new Intl.NumberFormat("id-ID", {
                      style: "currency",
                      currency: "IDR",
                      minimumFractionDigits: 0,
                    }).format(option.price)}
                  </option>
                ))}
              </select>
              <select
                value={formData.jenisParfum}
                onChange={(e) =>
                  handleInputChange("jenisParfum", e.target.value)
                }
                className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Pilih Jenis Parfum</option>
                {jenisParfumOptions.map((option, index) => (
                  <option key={index} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              placeholder="Example Notes: Brand X, Red, Size 42"
              value={formData.catatan}
              onChange={(e) => handleInputChange("catatan", e.target.value)}
              className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex justify-start">
              <button
                onClick={handleTambahkanSepatu}
                className="bg-[#22939e] box-border rounded font-sans text-white text-sm focus:outline-none leading-tight font-bold px-4 py-2 hover:bg-[#1a7480] transition-colors"
              >
                Tambahkan Sepatu
              </button>
            </div>
          </div>
        </div>
        {/* 3. Item Pesanan */}
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Item Pesanan
          </h2>
          {itemPesanan.length === 0 ? (
            <p className="text-gray-500 italic">
              Belum ada item yang ditambahkan
            </p>
          ) : (
            <div className="space-y-3">
              {" "}
              {itemPesanan.map((item, index) => {
                const service = jenisLayananOptions.find(
                  (s) => s.id.toString() === item.jenisLayanan.toString()
                );
                return (
                  <div
                    key={item.id}
                    className="bg-gray-50 rounded-lg p-4 flex justify-between items-start"
                  >
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">
                        Sepatu {item.id}
                      </h3>
                      <div className="text-sm text-gray-600 space-y-1 mt-2">
                        <p>
                          <span className="font-medium">Jenis Layanan:</span>{" "}
                          {service?.name || item.jenisLayanan}
                        </p>
                        <p>
                          <span className="font-medium">Jenis Parfum:</span>{" "}
                          {item.jenisParfum}
                        </p>
                        <p>
                          <span className="font-medium">Catatan:</span>{" "}
                          {item.catatan}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await niceConfirm({
                          title: "Hapus item?",
                          message: `Sepatu ${
                            index + 1
                          } akan dihapus dari pesanan.`,
                          confirmText: "Ya, hapus",
                          cancelText: "Batal",
                          tone: "warning",
                        });
                        if (ok) {
                          handleHapusItem(item.id); // tetap pakai fungsi aslinya
                          toast.success("Item dihapus.");
                        }
                      }}
                      className="bg-[#ff3b30] rounded-[2.2px] w-12 h-5 text-white text-xs flex items-center justify-center hover:bg-[#e6342a] transition-colors ml-4"
                    >
                      Hapus
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>{" "}
        {/* 4. Metode Pembayaran */}
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Metode Pembayaran
          </h2>
          <div className="space-y-4">
            {" "}
            {/* Radio Buttons for Payment Timing */}
            <div className="space-y-3">
              <label className="flex items-center cursor-pointer">
                <div className="relative">
                  <input
                    type="radio"
                    name="waktuPembayaran"
                    value="sebelum"
                    checked={formData.waktuPembayaran === "sebelum"}
                    onChange={(e) =>
                      handleInputChange("waktuPembayaran", e.target.value)
                    }
                    className="sr-only"
                  />
                  <div
                    className={`w-5 h-5 border-2 flex items-center justify-center transition-all duration-200 ${
                      formData.waktuPembayaran === "sebelum"
                        ? "bg-[#22939e] bg-[#22939e]-600"
                        : "bg-white border-gray-300 hover:border-[#22939e]-400"
                    }`}
                  >
                    {formData.waktuPembayaran === "sebelum" && (
                      <svg
                        className="w-3 h-3 text-white"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                    )}
                  </div>
                </div>
                <span className="ml-3 text-gray-700">
                  Bayar Sebelum Sepatu Selesai
                </span>
              </label>

              <label className="flex items-center cursor-pointer">
                <div className="relative">
                  <input
                    type="radio"
                    name="waktuPembayaran"
                    value="sesudah"
                    checked={formData.waktuPembayaran === "sesudah"}
                    onChange={(e) =>
                      handleInputChange("waktuPembayaran", e.target.value)
                    }
                    className="sr-only"
                  />
                  <div
                    className={`w-5 h-5 border-2 flex items-center justify-center transition-all duration-200 ${
                      formData.waktuPembayaran === "sesudah"
                        ? "bg-[#22939e] border-[#22939e]-600"
                        : "bg-white border-gray-300 hover:border-[#22939e]-400"
                    }`}
                  >
                    {formData.waktuPembayaran === "sesudah" && (
                      <svg
                        className="w-3 h-3 text-white"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                    )}
                  </div>
                </div>
                <span className="ml-3 text-gray-700">
                  Bayar Sesudah Sepatu Selesai
                </span>
              </label>
            </div>
            {/* Dropdown */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <select
                value={formData.statusPembayaran}
                onChange={(e) =>
                  handleInputChange("statusPembayaran", e.target.value)
                }
                className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Menunggu Verifikasi</option>
                {statusPembayaranOptions.map((option, index) => (
                  <option key={index} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              <select
                value={formData.metodePembayaran}
                onChange={(e) =>
                  handleInputChange("metodePembayaran", e.target.value)
                }
                className="block w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Pilih metode pembayaran</option>
                {metodePembayaranOptions.map((option, index) => (
                  <option key={index} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
            {/* Upload Bukti Pembayaran */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Bukti Pembayaran
              </label>
              <div className="flex">
                <button
                  type="button"
                  onClick={handleFileButtonClick}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-l-md bg-gray-50 text-gray-700 hover:bg-gray-100 transition-colors"
                >
                  Pilih File
                </button>
                <div className="flex-grow border border-l-0 border-gray-300 rounded-r-md py-2 px-3 text-gray-500 bg-white">
                  {formData.buktiPembayaran
                    ? formData.buktiPembayaran.name
                    : "pilih file"}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            </div>
          </div>
        </div>
        {/* 5. Jumlah Yang Harus Dibayar */}
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Jumlah Yang Harus Dibayar
          </h2>
          <div className="bg-gray-50 rounded-lg p-4 space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-700">Jumlah Jasa:</span>
              <span className="text-gray-900">Rp {totals.jumlahJasa}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-700">Ongkos Kirim:</span>
              <span className="text-gray-900">Rp {totals.ongkosKirim}</span>
            </div>
            <hr className="my-2" />
            <div className="flex justify-between font-bold text-lg">
              <span className="text-gray-900">Total:</span>
              <span className="text-gray-900">Rp {totals.total}</span>
            </div>
          </div>
        </div>
        {/* Footer Halaman (Tombol Aksi Global) */}
        <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
          <button
            onClick={handleBatal}
            className="bg-[#ff3b30] text-white rounded px-4 py-2 font-bold hover:bg-[#e6342a] transition-colors"
          >
            Batal
          </button>
          <button
            onClick={handleSimpan}
            className="bg-[#22939e] text-white rounded px-4 py-2 font-bold hover:bg-[#1a7480] transition-colors"
          >
            Simpan
          </button>{" "}
        </div>
      </div>

      {/* Modal Layanan Antar-Jemput */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              {/* Header Modal */}
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900">
                  Layanan Antar-Jemput di Alas Klasik Shoes Clean
                </h2>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Content Modal */}
              <div className="space-y-6">
                {/* Ketentuan Gratis */}
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <h3 className="font-semibold text-green-800 mb-2">
                    1. Gratis untuk alamat berjarak ≤ 5 km dari toko
                  </h3>
                  <p className="text-green-700 text-sm">
                    (masih ditoleransi hingga 5,5 km, jadi 5,5 km tetap gratis).
                  </p>
                </div>

                {/* Ketentuan Berbayar */}
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <h3 className="font-semibold text-yellow-800 mb-2">
                    2. Jika jarak lebih dari 5,5 km, dikenakan biaya Rp 5.000
                    per km
                  </h3>
                  <p className="text-yellow-700 text-sm">
                    untuk tiap 1× perjalanan (antar atau jemput).
                  </p>
                </div>

                {/* Contoh Perhitungan */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h3 className="font-semibold text-blue-800 mb-3">
                    3. Contoh perhitungan
                  </h3>
                  <div className="space-y-3 text-blue-700 text-sm">
                    <div>
                      <p className="font-medium">
                        • Alamat 7 km (selisih 2 km) dan ingin antar + jemput:
                      </p>
                      <p className="ml-4">
                        2 km × Rp 5.000 = Rp 10.000 per perjalanan → total Rp
                        20.000.
                      </p>
                    </div>
                    <div>
                      <p className="font-medium">
                        • Alamat 5,5 km: tetap gratis.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Cara Mengisi Form */}
                <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                  <h3 className="font-semibold text-purple-800 mb-3">
                    4. Cara mengisi formulir pesanan
                  </h3>
                  <div className="space-y-2 text-purple-700 text-sm">
                    <p>
                      • Di kolom "Penambahan Biaya Antar-Jemput", tuliskan
                      selisih jarak (km) di atas 5 km.
                    </p>
                    <p className="ml-4">
                      <span className="font-medium">Contoh:</span> jika alamat
                      anda 7 km, tulis 2 (untuk antar/jemput), jika ingin antar
                      dan jemput maka tulis 4.
                    </p>
                    <p>
                      • Sistem otomatis menghitung biaya tambahan Rp 5.000 per
                      km untuk setiap perjalanan.
                    </p>
                  </div>
                </div>

                {/* Alamat Toko */}
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
                    <MapPin className="w-5 h-5" />
                    5. Alamat toko
                  </h3>
                  <p className="text-gray-700 text-sm mb-2">
                    Link Google Map Toko Kami:
                  </p>
                  <a
                    href="https://maps.app.goo.gl/aLdpRR3UWkPihtux8"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800 underline text-sm"
                  >
                    https://maps.app.goo.gl/aLdpRR3UWkPihtux8
                  </a>
                </div>
              </div>

              {/* Footer Modal */}
              <div className="mt-8 flex justify-end">
                <button
                  onClick={() => setShowModal(false)}
                  className="bg-[#22939e] text-white px-6 py-2 rounded-lg hover:bg-[#1a7480] transition-colors"
                >
                  Mengerti
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TambahPesanan;
