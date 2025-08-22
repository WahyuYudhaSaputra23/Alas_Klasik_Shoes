import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Plus,
  Minus,
  MapPin,
  Phone,
  User,
  Calendar,
  CreditCard,
  Wallet,
  Building2,
  Smartphone,
  X,
  Download,
} from "lucide-react";
import apiClient from "../utils/apiClient.js";
import QRISImage from "../assets/QRIS.jpg";
import { toast, confirm as niceConfirm } from "../utils/niceAlert.js";

const OrderForm = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [services, setServices] = useState([]);
  const [servicesLoading, setServicesLoading] = useState(true);

  const [formData, setFormData] = useState({
    // Informasi Pelanggan
    namaLengkap: "",
    nomorTelepon: "",
    alamatLengkap: "",
    tanggalPenjemputan: "",
    waktuPenjemputan: "",
    penjemputanAntarJemput: 0,
    // Detail Sepatu & Layanan
    jenisLayanan: "",
    perfume_type: "",
    special_notes: "",
    // Metode Pembayaran
    metodePembayaran: "",

    // Waktu Pembayaran
    waktuPembayaran: "", // 'sebelum' or 'sesudah'
    // Unggah Bukti Pembayaran
    buktiPembayaran: null,
  });
  const [orderItems, setOrderItems] = useState([]);
  const [showModal, setShowModal] = useState(false);

  // Payment mode state
  const [isPaymentMode, setIsPaymentMode] = useState(false);
  const [existingOrderData, setExistingOrderData] = useState(null);

  // Check authentication status on component mount
  useEffect(() => {
    const isLoggedIn = localStorage.getItem("isLoggedIn");
    if (!isLoggedIn || isLoggedIn !== "true") {
      navigate("/login");
      return;
    }
  }, [navigate]);
  // Get user email from localStorage
  const getUserEmail = () => {
    const userData = localStorage.getItem("userData");
    if (userData) {
      return JSON.parse(userData).email;
    }
    return null;
  };

  // Normalisasi nomor telepon (0xxx -> +62xxx)
  const normalizePhone = (raw) => {
    if (!raw) return "";
    const digits = String(raw).replace(/[^\d+]/g, "");
    if (digits.startsWith("+62")) return digits;
    if (digits.startsWith("0")) return "+62" + digits.slice(1);
    return digits;
  };

  // Download QRIS image function
  const downloadQRIS = () => {
    const link = document.createElement("a");
    link.href = QRISImage;
    link.download = "QRIS-AlasKlasik.jpg";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }; // Handle selected service from navigation or payment mode
  useEffect(() => {
    // Check if this is payment mode
    const paymentMode = location.state?.isPaymentMode;
    const orderData = location.state?.orderData;

    if (paymentMode && orderData) {
      setIsPaymentMode(true);
      setExistingOrderData(orderData); // Pre-fill form data from existing order
      // Parse pickup_date DATETIME field into separate date and time components
      let tanggalPenjemputan = "";
      let waktuPenjemputan = "";

      if (orderData.pickup_date) {
        const pickupDateTime = new Date(orderData.pickup_date);
        if (!isNaN(pickupDateTime.getTime())) {
          // Format date as YYYY-MM-DD for date input
          tanggalPenjemputan = pickupDateTime.toISOString().split("T")[0]; // Map time to predefined time slots
          const hours = pickupDateTime.getHours();

          // Map to closest time slot
          if (hours >= 8 && hours < 12) {
            waktuPenjemputan = "08:00-10:00";
          } else if (hours >= 12 && hours < 14) {
            waktuPenjemputan = "12:00-14:00";
          } else if (hours >= 14 && hours < 16) {
            waktuPenjemputan = "14:00-16:00";
          } else if (hours >= 16 && hours < 18) {
            waktuPenjemputan = "16:00-18:00";
          } else {
            // Default to first time slot if outside business hours
            waktuPenjemputan = "08:00-10:00";
          }
        }
      }

      setFormData((prev) => ({
        ...prev,
        namaLengkap: orderData.customer_name || "",
        nomorTelepon: orderData.customer_phone || "",
        alamatLengkap: orderData.customer_address || "",
        tanggalPenjemputan: tanggalPenjemputan,
        waktuPenjemputan: waktuPenjemputan,
        penjemputanAntarJemput: Math.max(
          0,
          (orderData.delivery_fee || 0) / 5000
        ),
        // Keep original payment timing - don't force to 'sebelum' in payment mode
        waktuPembayaran: "sesudah", // Set to 'sesudah' since customer is paying after order creation
        metodePembayaran: orderData.payment_method || "",
      }));

      // Create order items from existing order data
      if (orderData.service_name && orderData.total_price) {
        const servicePrice =
          orderData.total_price - (orderData.delivery_fee || 0);
        setOrderItems([
          {
            id: orderData.id,
            name: `Sepatu (${orderData.service_name})`,
            service: orderData.service_name,
            serviceId: orderData.service_id,
            price: servicePrice,
            quantity: 1,
            perfumeType: orderData.perfume_type || "",
            specialNotes: orderData.special_notes || "",
          },
        ]);
      } else if (
        orderData.items &&
        Array.isArray(orderData.items) &&
        orderData.items.length > 0
      ) {
        // Handle multiple items if they exist
        const items = orderData.items.map((item, index) => ({
          id: item.id || `item-${index}`,
          name: `Sepatu ${index + 1} (${
            item.service_name || orderData.service_name
          })`,
          service: item.service_name || orderData.service_name,
          serviceId: item.service_id || orderData.service_id,
          price: item.price || orderData.total_price / orderData.items.length,
          quantity: 1,
          perfumeType: item.perfume_type || "",
          specialNotes: item.special_notes || "",
        }));
        setOrderItems(items);
      }
    } else {
      // Normal mode - handle selected service from navigation
      const selectedService = location.state?.selectedService;
      if (selectedService) {
        setFormData((prev) => ({
          ...prev,
          jenisLayanan: selectedService.id.toString(),
        }));
      }
    }
  }, [location.state]);

  // Fetch services from API
  useEffect(() => {
    fetchServices();
  }, []);
  const fetchServices = async () => {
    try {
      setServicesLoading(true);

      // Get all services without pagination limits
      const params = {
        page: 1,
        limit: 1000, // Set a high limit to ensure we get all services
        active_only: true, // Only show active services for customer orders
      };

      const response = await apiClient.getServices(params);

      if (response.status === "success" && response.data) {
        // Filter only active services (redundant with active_only param but kept for safety)
        const activeServices = response.data.services.filter(
          (service) => service.is_active
        );
        setServices(activeServices);
      }
    } catch (error) {
      console.error("Error fetching services:", error);
      // Set fallback services if API fails
      setServices([
        { id: 1, name: "Deep Clean", price: 25000 },
        { id: 2, name: "Basic Clean", price: 15000 },
        { id: 3, name: "Premium Care", price: 35000 },
        { id: 4, name: "Fast Clean", price: 20000 },
        { id: 5, name: "Whitening", price: 28000 },
        { id: 6, name: "Repaint", price: 45000 },
      ]);
    } finally {
      setServicesLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleFileChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      buktiPembayaran: e.target.files[0],
    }));
  };

  const removeItem = (id) => {
    setOrderItems((prev) => prev.filter((item) => item.id !== id));
  };

  const addItemToOrder = () => {
    // Validate required fields
    if (!formData.jenisLayanan || !formData.perfume_type) {
      toast.warning("Silakan pilih jenis layanan dan parfum terlebih dahulu!");
      return;
    }

    // Find selected service details
    const selectedService = services.find(
      (service) => service.id.toString() === formData.jenisLayanan
    );
    if (!selectedService) {
      toast.error("Layanan tidak ditemukan!");
      return;
    } // Create new order item
    const newOrderItem = {
      id: Date.now(), // Use timestamp as unique ID
      name: `Sepatu ${orderItems.length + 1}`, // Auto-increment name
      service: selectedService.name,
      serviceId: selectedService.id,
      price: selectedService.price,
      quantity: 1, // Always 1 since each item represents one shoe
      perfumeType: formData.perfume_type,
      specialNotes: formData.special_notes || "",
    };

    // Add to order items
    setOrderItems((prev) => [...prev, newOrderItem]);

    // Reset form fields for next item
    setFormData((prev) => ({
      ...prev,
      jenisLayanan: "",
      perfume_type: "",
      special_notes: "",
    }));

    toast.success("Item berhasil ditambahkan ke pesanan!");
  };
  const subtotal = orderItems.reduce((sum, item) => sum + item.price, 0);
  const deliveryFee = formData.penjemputanAntarJemput * 5000; // 5000 per km
  const total = subtotal + deliveryFee;
  const handleSubmit = async (e) => {
    e.preventDefault();
    // Validate customer information
    if (
      !formData.namaLengkap ||
      !formData.nomorTelepon ||
      !formData.alamatLengkap
    ) {
      toast.warning("Silakan lengkapi informasi pelanggan!");
      return;
    }

    // Validate phone number format (basic validation)
    const phoneRegex = /^[+]?[\d\s\-()]+$/;
    if (!phoneRegex.test(formData.nomorTelepon)) {
      toast.error(
        "Format nomor telepon tidak valid. Gunakan angka, spasi, tanda hubung, atau tanda kurung."
      );
      return;
    }

    if (!formData.tanggalPenjemputan || !formData.waktuPenjemputan) {
      toast.warning("Silakan pilih tanggal dan waktu penjemputan!");
      return;
    }

    // Validate order items instead of formData.jenisLayanan
    if (orderItems.length === 0) {
      toast.warning("Silakan tambahkan minimal satu item pesanan!");
      return;
    }

    if (!formData.metodePembayaran) {
      toast.warning("Silakan pilih metode pembayaran!");
      return;
    }

    if (!formData.waktuPembayaran) {
      toast.warning("Silakan pilih waktu pembayaran!");
      return;
    }

    // For payment mode, validate payment proof is required
    if (isPaymentMode && !formData.buktiPembayaran) {
      toast.error("Silakan unggah bukti pembayaran!");
      return;
    }

    // For normal mode, validate payment proof only if "bayar sebelum" is selected
    if (
      !isPaymentMode &&
      formData.waktuPembayaran === "sebelum" &&
      !formData.buktiPembayaran
    ) {
      toast.error(
        'Silakan unggah bukti pembayaran karena Anda memilih "Bayar Sebelum Sepatu Selesai"!'
      );
      return;
    }

    try {
      // Get user email from localStorage
      const userEmail = getUserEmail();
      if (!userEmail) {
        toast.error("Silakan login terlebih dahulu untuk melakukan pemesanan!");
        return;
      }

      if (isPaymentMode && existingOrderData) {
        // Payment mode - update existing order
        const formDataWithFile = new FormData();

        // Append payment data (remove payment_timing as it's not supported by backend)
        formDataWithFile.append("payment_method", formData.metodePembayaran);
        formDataWithFile.append("payment_status", "pending_verification");

        // Append the payment proof file
        if (formData.buktiPembayaran) {
          formDataWithFile.append("payment_proof", formData.buktiPembayaran);
        }

        // Update the existing order
        const response = await apiClient.updateOrderPayment(
          existingOrderData.id,
          formDataWithFile
        );

        if (response.status === "success") {
          toast.success(
            'Pembayaran berhasil disimpan! Status pembayaran berubah menjadi "Menunggu Verifikasi".'
          );
          navigate("/pesanan");
        }
      } else {
        // Normal mode - create new order
        // Prepare items array for API
        const items = orderItems.map((item) => ({
          service_id: item.serviceId,
          perfume_type: item.perfumeType,
          special_notes: item.specialNotes || null,
        })); // Prepare order data for API

        const firstItem = items[0] || {};

        const orderData = {
          customer_name: formData.namaLengkap,
          customer_phone: formData.nomorTelepon,
          customer_email: userEmail, // Use email from localStorage
          customer_address: formData.alamatLengkap,
          pickup_date: formData.tanggalPenjemputan, // Backend only supports pickup_date
          pickup_time_slot: formData.waktuPenjemputan,
          delivery_fee: deliveryFee,
          total_price: subtotal, // Send calculated subtotal (without delivery fee)
          payment_method: formData.metodePembayaran,
          payment_status: formData.buktiPembayaran
            ? "pending_verification"
            : "unpaid",
          perfume_type: firstItem.perfume_type || null,
          special_notes: firstItem.special_notes || null,
          items: items, // Send multiple items array
          shoe_brand: "Multiple Items", // Placeholder for multiple items
          shoe_color: "Various", // Placeholder for multiple items
          shoe_size: "Various", // Placeholder for multiple items
        }; // Submit order to API
        let response;

        if (formData.buktiPembayaran) {
          // Use FormData for file upload
          const formDataWithFile = new FormData();
          // Append all order data
          Object.keys(orderData).forEach((key) => {
            if (orderData[key] !== null && orderData[key] !== undefined) {
              if (key === "items") {
                // Handle items array specially
                formDataWithFile.append(
                  "items",
                  JSON.stringify(orderData[key])
                );
              } else {
                formDataWithFile.append(key, orderData[key]);
              }
            }
          });

          // Append the payment proof file
          formDataWithFile.append("payment_proof", formData.buktiPembayaran);

          response = await apiClient.createOrderWithFile(formDataWithFile);
        } else {
          response = await apiClient.createOrder(orderData);
        }

        if (response.status === "success") {
          toast.success(
            `Pesanan berhasil dibuat! Dengan Nomor Pesanan: ${response.data.order.order_number}`
          );

          // Reset form after successful submission
          setFormData({
            namaLengkap: "",
            nomorTelepon: "",
            alamatLengkap: "",
            tanggalPenjemputan: "",
            waktuPenjemputan: "",
            penjemputanAntarJemput: 0,
            jenisLayanan: "",
            perfume_type: "",
            special_notes: "",
            metodePembayaran: "",
            waktuPembayaran: "",
            buktiPembayaran: null,
          });
          setOrderItems([]);

          window.dispatchEvent(new CustomEvent("orders:changed"));

          // Redirect to pesanan page
          navigate("/pesanan");
        }
      }
    } catch (error) {
      console.error("Error submitting order:", error);
      if (isPaymentMode) {
        toast.error(
          "Terjadi kesalahan saat menyimpan pembayaran. Silakan coba lagi."
        );
      } else {
        toast.error(
          "Terjadi kesalahan saat mengirim pesanan. Silakan coba lagi."
        );
      }
    }
  };
  return (
    <div className="min-h-screen bg-[#fdfdfd]">
      {/* Hero Section */}
      <section className="relative bg-[#22939e] overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-[#22939e]/90 to-[#1a7480]/90"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          {" "}
          <div className="text-center">
            <h1 className="text-4xl lg:text-5xl font-bold text-white leading-tight mb-4">
              {isPaymentMode ? "Pembayaran Pesanan" : "Formulir Pemesanan"}
            </h1>
            <p className="text-xl text-blue-100 leading-relaxed max-w-2xl mx-auto">
              {isPaymentMode
                ? "Lengkapi pembayaran untuk pesanan yang sudah ada"
                : "Lengkapi data di bawah untuk memproses pesanan Anda"}
            </p>
          </div>
        </div>
      </section>
      {/* Order Form */}
      <section className="py-12 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <form onSubmit={handleSubmit} noValidate className="space-y-8">
            {/* Informasi Pelanggan */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <User className="w-5 h-5 text-[#22939e]" />
                Informasi Pelanggan
              </h2>

              {!isPaymentMode && (
                <div className="flex justify-end mb-4">
                  <button
                    type="button"
                    aria-label="Isi form dengan data profil"
                    onClick={async () => {
                      try {
                        const res = await apiClient.getMyProfile();
                        const user =
                          res?.data?.user ||
                          res?.data?.data ||
                          res?.data ||
                          res;
                        if (!user) return;
                        setFormData((prev) => ({
                          ...prev,
                          ...(user?.name && { namaLengkap: user.name }),
                          ...(user?.phone && {
                            nomorTelepon: normalizePhone(user.phone),
                          }),
                          ...(user?.address && { alamatLengkap: user.address }),
                        }));
                      } catch (e) {
                        console.warn("Prefill profil gagal:", e);
                      }
                    }}
                    className="text-xs px-3 py-1 rounded-md bg-[#22939e] text-white hover:bg-[#1a7480] transition-colors"
                  >
                    Gunakan data profil
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nama Lengkap *
                  </label>
                  <input
                    type="text"
                    name="namaLengkap"
                    value={formData.namaLengkap}
                    onChange={handleInputChange}
                    placeholder="Masukkan nama lengkap"
                    disabled={isPaymentMode}
                    className={`w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#22939e] focus:border-transparent ${
                      isPaymentMode
                        ? "bg-gray-100 text-gray-600 cursor-not-allowed"
                        : ""
                    }`}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nomor Telepon *
                  </label>
                  <input
                    type="tel"
                    name="nomorTelepon"
                    value={formData.nomorTelepon}
                    onChange={handleInputChange}
                    placeholder="08xx xxxx xxxx"
                    disabled={isPaymentMode}
                    className={`w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#22939e] focus:border-transparent ${
                      isPaymentMode
                        ? "bg-gray-100 text-gray-600 cursor-not-allowed"
                        : ""
                    }`}
                    required
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Alamat Lengkap *
                  </label>
                  <textarea
                    name="alamatLengkap"
                    value={formData.alamatLengkap}
                    onChange={handleInputChange}
                    placeholder="Jl. Nama Jalan No. XX, Kelurahan, Kecamatan, Kota"
                    rows="3"
                    disabled={isPaymentMode}
                    className={`w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#22939e] focus:border-transparent ${
                      isPaymentMode
                        ? "bg-gray-100 text-gray-600 cursor-not-allowed"
                        : ""
                    }`}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tanggal Penjemputan *
                  </label>
                  <input
                    type="date"
                    name="tanggalPenjemputan"
                    value={formData.tanggalPenjemputan}
                    onChange={handleInputChange}
                    disabled={isPaymentMode}
                    className={`w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#22939e] focus:border-transparent ${
                      isPaymentMode
                        ? "bg-gray-100 text-gray-600 cursor-not-allowed"
                        : ""
                    }`}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Waktu Penjemputan *
                  </label>
                  <select
                    name="waktuPenjemputan"
                    value={formData.waktuPenjemputan}
                    onChange={handleInputChange}
                    disabled={isPaymentMode}
                    className={`w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#22939e] focus:border-transparent ${
                      isPaymentMode
                        ? "bg-gray-100 text-gray-600 cursor-not-allowed"
                        : ""
                    }`}
                    required
                  >
                    <option value="">Pilih waktu</option>
                    <option value="10:00-12:00">10:00 - 12:00</option>
                    <option value="14:00-16:00">14:00 - 16:00</option>
                    <option value="18:00-20:00">18:00 - 20:00</option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Layanan Antar-Jemput
                  </label>
                  <p
                    id="pickup-help"
                    className="mt-1 mb-3 text-xs text-gray-500"
                  >
                    Detail biaya & ketentuan ada di tombol “Aturan”.
                  </p>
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
                      disabled={isPaymentMode}
                      className={`w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50 ${
                        isPaymentMode ? "opacity-50 cursor-not-allowed" : ""
                      }`}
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
                          penjemputanAntarJemput:
                            prev.penjemputanAntarJemput + 1,
                        }))
                      }
                      disabled={isPaymentMode}
                      className={`w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50 ${
                        isPaymentMode ? "opacity-50 cursor-not-allowed" : ""
                      }`}
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  {isPaymentMode && (
                    <p className="text-sm text-gray-500 mt-2">
                      Biaya antar-jemput sudah ditetapkan saat pemesanan
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(true)}
                className="mt-6 bg-[#22939e] text-white px-6 py-2 rounded-lg hover:bg-[#1a7480] transition-colors cursor-pointer"
              >
                Aturan
              </button>
            </div>{" "}
            {/* Detail Sepatu & Layanan - Hidden in payment mode */}
            {!isPaymentMode && (
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-6">
                  Detail Sepatu & Layanan
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Pilih Jenis Layanan *
                    </label>{" "}
                    <select
                      name="jenisLayanan"
                      value={formData.jenisLayanan}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#22939e] focus:border-transparent"
                      disabled={servicesLoading}
                    >
                      <option value="">
                        {servicesLoading
                          ? "Memuat layanan..."
                          : "Pilih layanan"}
                      </option>
                      {services.map((service) => (
                        <option key={service.id} value={service.id}>
                          {service.name} -{" "}
                          {apiClient.formatCurrency(service.price)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Jenis Parfum *
                    </label>{" "}
                    <select
                      name="perfume_type"
                      value={formData.perfume_type}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#22939e] focus:border-transparent"
                    >
                      <option value="">Pilih jenis parfum</option>
                      <option value="Vanila">Vanila</option>
                      <option value="Lime Lemon">Lime Lemon</option>
                      <option value="Bubblegum">Bubblegum</option>
                      <option value="Black Coffee">Black Coffee</option>
                      <option value="Apel">Apel</option>
                      <option value="No Parfum">No Parfum</option>
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Catatan Khusus
                    </label>{" "}
                    <textarea
                      name="special_notes"
                      value={formData.special_notes}
                      onChange={handleInputChange}
                      placeholder="Contoh Catatan: Merek X, Merah, Ukuran 42"
                      rows="3"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#22939e] focus:border-transparent"
                    />
                  </div>
                </div>{" "}
                <button
                  type="button"
                  onClick={addItemToOrder}
                  className="bg-[#22939e] text-white px-6 py-2 rounded-lg hover:bg-[#1a7480] transition-colors"
                >
                  Tambahkan Sepatu
                </button>
              </div>
            )}
            {/* Item Pesanan */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">
                {isPaymentMode ? "Detail Pesanan" : "Item Pesanan"}
              </h2>
              <div className="space-y-4">
                {orderItems.map((item, index) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-4 border border-gray-200 rounded-lg"
                  >
                    <div className="flex-1">
                      <p className="text-sm text-gray-600">
                        Jenis Layanan: {item.service}
                      </p>
                      <p className="text-sm text-gray-500">{item.type}</p>
                      {item.perfumeType && (
                        <p className="text-sm text-gray-500">
                          Jenis Parfum: {item.perfumeType}
                        </p>
                      )}
                      {item.specialNotes && (
                        <p className="text-sm text-gray-500">
                          Catatan: {item.specialNotes}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-4">
                      {" "}
                      {!isPaymentMode && (
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-700">
                            Sepatu {index + 1}
                          </span>
                        </div>
                      )}
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">
                          Rp {item.price.toLocaleString("id-ID")}
                        </p>
                        {isPaymentMode && (
                          <p className="text-sm text-gray-500">
                            Sepatu {index + 1}
                          </p>
                        )}
                      </div>
                      {!isPaymentMode && (
                        // di map item, tombol hapus:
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
                              removeItem(item.id);
                              toast.success("Item dihapus.");
                            }
                          }}
                          className="text-red-500 hover:text-red-700 p-1"
                        >
                          <span className="bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm">
                            ×
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            {/* Metode Pembayaran */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-[#22939e]" />
                Metode Pembayaran
              </h2>
              <div className="space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h3 className="font-semibold text-blue-800 mb-2">
                    Informasi Pembayaran
                  </h3>
                  <p className="text-blue-700 text-sm">
                    Pilih metode pembayaran yang Anda inginkan. Jika Anda
                    memiliki bukti pembayaran, unggah pada bagian selanjutnya
                    untuk verifikasi otomatis.
                  </p>
                </div>
              </div>{" "}
              {/* Waktu Pembayaran */}
              <div className="mt-6">
                <label className="block text-sm font-medium text-gray-700 mb-4">
                  Waktu Pembayaran
                  {isPaymentMode && (
                    <span className="ml-2 text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                      Sudah dipilih saat pemesanan
                    </span>
                  )}
                </label>{" "}
                <div className="space-y-3">
                  <div className="flex items-center">
                    <input
                      type="radio"
                      id="bayar-sebelum"
                      name="waktuPembayaran"
                      value="sebelum"
                      checked={formData.waktuPembayaran === "sebelum"}
                      onChange={handleInputChange}
                      disabled={isPaymentMode}
                      className={`w-4 h-4 text-[#22939e] border-gray-300 focus:ring-[#22939e] rounded-none appearance-none border-2 checked:bg-[#22939e] checked:border-[#22939e] relative ${
                        isPaymentMode
                          ? "opacity-50 cursor-not-allowed"
                          : "cursor-pointer"
                      }`}
                      style={{
                        background:
                          formData.waktuPembayaran === "sebelum"
                            ? "#22939e"
                            : "white",
                        borderColor:
                          formData.waktuPembayaran === "sebelum"
                            ? "#22939e"
                            : "#d1d5db",
                      }}
                    />
                    {formData.waktuPembayaran === "sebelum" && (
                      <div className="absolute w-4 h-4 pointer-events-none">
                        <svg
                          className="w-3 h-3 text-white absolute top-0.5 left-0.5"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </div>
                    )}
                    <label
                      htmlFor="bayar-sebelum"
                      className={`ml-3 text-sm cursor-pointer ${
                        isPaymentMode ? "text-gray-500" : "text-gray-700"
                      }`}
                    >
                      Bayar Sebelum Sepatu Selesai
                    </label>
                  </div>
                  <div className="flex items-center relative">
                    <input
                      type="radio"
                      id="bayar-sesudah"
                      name="waktuPembayaran"
                      value="sesudah"
                      checked={formData.waktuPembayaran === "sesudah"}
                      onChange={handleInputChange}
                      disabled={isPaymentMode}
                      className={`w-4 h-4 text-[#22939e] border-gray-300 focus:ring-[#22939e] rounded-none appearance-none border-2 checked:bg-[#22939e] checked:border-[#22939e] relative ${
                        isPaymentMode
                          ? "opacity-50 cursor-not-allowed"
                          : "cursor-pointer"
                      }`}
                      style={{
                        background:
                          formData.waktuPembayaran === "sesudah"
                            ? "#22939e"
                            : "white",
                        borderColor:
                          formData.waktuPembayaran === "sesudah"
                            ? "#22939e"
                            : "#d1d5db",
                      }}
                    />
                    {formData.waktuPembayaran === "sesudah" && (
                      <div className="absolute w-4 h-4 pointer-events-none">
                        <svg
                          className="w-3 h-3 text-white absolute top-0.5 left-0.5"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </div>
                    )}
                    <label
                      htmlFor="bayar-sesudah"
                      className={`ml-3 text-sm cursor-pointer ${
                        isPaymentMode ? "text-gray-500" : "text-gray-700"
                      }`}
                    >
                      Bayar Setelah Sepatu Selesai
                    </label>
                  </div>
                </div>
              </div>
              <div className="mt-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Pilih metode pembayaran
                </label>{" "}
                <select
                  name="metodePembayaran"
                  value={formData.metodePembayaran}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#22939e] focus:border-transparent"
                >
                  <option value="">Pilih metode pembayaran</option>
                  <option value="qris">QRIS</option>
                  <option value="cash">Cash</option>{" "}
                </select>
              </div>
              {/* QRIS Display Section */}
              {formData.metodePembayaran === "qris" && (
                <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-6">
                  <div className="text-center">
                    <h3 className="text-lg font-semibold text-blue-800 mb-4">
                      Scan QRIS untuk Pembayaran
                    </h3>
                    <div className="bg-white rounded-lg p-4 inline-block shadow-md">
                      <img
                        src={QRISImage}
                        alt="QRIS Alas Klasik"
                        className="w-64 h-64 object-contain mx-auto"
                      />
                    </div>{" "}
                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={downloadQRIS}
                        className="inline-flex items-center gap-2 bg-[#22939e] text-white px-6 py-3 rounded-lg hover:bg-[#1a7480] transition-colors cursor-pointer"
                      >
                        <Download className="w-5 h-5" />
                        Download QRIS
                      </button>
                    </div>
                    <div className="mt-4 text-sm text-blue-700">
                      <p>
                        • Scan QRIS menggunakan aplikasi mobile banking atau
                        e-wallet
                      </p>
                      <p>
                        • Pastikan nominal pembayaran sesuai dengan total
                        pesanan
                      </p>
                      <p>
                        • Simpan bukti pembayaran untuk diupload pada langkah
                        selanjutnya
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>{" "}
            {/* Unggah Bukti Pembayaran */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">
                {isPaymentMode
                  ? "Unggah Bukti Pembayaran (Wajib)"
                  : formData.waktuPembayaran === "sebelum"
                  ? "Unggah Bukti Pembayaran (Wajib)"
                  : "Unggah Bukti Pembayaran (Opsional)"}
              </h2>

              {isPaymentMode ? (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                  <h3 className="font-semibold text-green-800 mb-2">
                    ✅ Mode Pembayaran
                  </h3>
                  <div className="text-green-700 text-sm space-y-1">
                    <p>
                      • Anda sedang melakukan pembayaran untuk pesanan yang
                      sudah ada
                    </p>
                    <p>• Bukti pembayaran WAJIB diunggah untuk melanjutkan</p>
                    <p>
                      • Status pembayaran akan berubah menjadi "Menunggu
                      Verifikasi" setelah upload
                    </p>
                    <p>
                      • Pesanan ini dibuat dengan pilihan "Bayar Setelah Sepatu
                      Selesai"
                    </p>
                  </div>
                </div>
              ) : formData.waktuPembayaran === "sebelum" ? (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
                  <h3 className="font-semibold text-red-800 mb-2">
                    ⚠️ Wajib Upload Bukti Pembayaran
                  </h3>
                  <div className="text-red-700 text-sm space-y-1">
                    <p>• Anda memilih "Bayar Sebelum Sepatu Selesai"</p>
                    <p>
                      • Bukti pembayaran WAJIB diunggah sebelum dapat mengirim
                      pesanan
                    </p>
                    <p>
                      • Status pembayaran akan berubah menjadi "Menunggu
                      Verifikasi" setelah upload
                    </p>
                  </div>
                </div>
              ) : formData.waktuPembayaran === "sesudah" ? (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                  <h3 className="font-semibold text-blue-800 mb-2">
                    Informasi Pembayaran
                  </h3>
                  <div className="text-blue-700 text-sm space-y-1">
                    <p>• Anda memilih "Bayar Setelah Sepatu Selesai"</p>
                    <p>• Upload bukti pembayaran bersifat opsional</p>
                    <p>
                      • Anda dapat melakukan pembayaran setelah sepatu selesai
                      dikerjakan
                    </p>
                  </div>
                </div>
              ) : (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                  <h3 className="font-semibold text-yellow-800 mb-2">
                    Informasi Penting
                  </h3>
                  <div className="text-yellow-700 text-sm space-y-1">
                    <p>• Silakan pilih waktu pembayaran terlebih dahulu</p>
                    <p>
                      • Upload bukti pembayaran akan disesuaikan dengan pilihan
                      waktu pembayaran
                    </p>
                  </div>
                </div>
              )}
              <div
                className={`border-2 border-dashed rounded-lg p-6 text-center ${
                  isPaymentMode && !formData.buktiPembayaran
                    ? "border-red-300 bg-red-50"
                    : formData.waktuPembayaran === "sebelum" &&
                      !formData.buktiPembayaran
                    ? "border-red-300 bg-red-50"
                    : "border-gray-300"
                }`}
              >
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                  id="bukti-pembayaran"
                />
                <label
                  htmlFor="bukti-pembayaran"
                  className="cursor-pointer flex flex-col items-center"
                >
                  <div
                    className={`w-16 h-16 rounded-lg flex items-center justify-center mb-4 ${
                      (isPaymentMode && !formData.buktiPembayaran) ||
                      (formData.waktuPembayaran === "sebelum" &&
                        !formData.buktiPembayaran)
                        ? "bg-red-100"
                        : "bg-gray-100"
                    }`}
                  >
                    <Building2
                      className={`w-8 h-8 ${
                        (isPaymentMode && !formData.buktiPembayaran) ||
                        (formData.waktuPembayaran === "sebelum" &&
                          !formData.buktiPembayaran)
                          ? "text-red-400"
                          : "text-gray-400"
                      }`}
                    />
                  </div>
                  <p
                    className={`mb-2 ${
                      (isPaymentMode && !formData.buktiPembayaran) ||
                      (formData.waktuPembayaran === "sebelum" &&
                        !formData.buktiPembayaran)
                        ? "text-red-600 font-semibold"
                        : "text-gray-600"
                    }`}
                  >
                    {(isPaymentMode && !formData.buktiPembayaran) ||
                    (formData.waktuPembayaran === "sebelum" &&
                      !formData.buktiPembayaran)
                      ? "⚠️ Klik untuk mengunggah bukti pembayaran (WAJIB)"
                      : "Klik untuk mengunggah bukti pembayaran"}
                  </p>
                  <p className="text-sm text-gray-500">
                    Format: JPG, PNG, PDF (Max: 5MB)
                  </p>
                </label>
                {formData.buktiPembayaran && (
                  <p className="mt-4 text-sm text-green-600">
                    ✅ File dipilih: {formData.buktiPembayaran.name}
                  </p>
                )}
                {((isPaymentMode && !formData.buktiPembayaran) ||
                  (formData.waktuPembayaran === "sebelum" &&
                    !formData.buktiPembayaran)) && (
                  <p className="mt-4 text-sm text-red-600">
                    ❌ Bukti pembayaran belum diunggah
                  </p>
                )}
              </div>
            </div>
            {/* Jumlah Yang Harus Dibayar */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">
                Jumlah Yang Harus Dibayar
              </h2>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Jumlah Item:</span>
                  <span className="text-gray-900">
                    Rp {subtotal.toLocaleString("id-ID")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Ongkos Kirim:</span>
                  <span className="text-gray-900">
                    Rp {deliveryFee.toLocaleString("id-ID")}
                  </span>
                </div>
                <div className="border-t border-gray-200 pt-3">
                  <div className="flex justify-between text-lg font-bold">
                    <span className="text-gray-900">Total Pembayaran:</span>
                    <span className="text-[#22939e]">
                      Rp {total.toLocaleString("id-ID")}
                    </span>
                  </div>
                </div>
              </div>
            </div>{" "}
            {/* Submit Button */}
            <div>
              <button
                type="submit"
                disabled={
                  isPaymentMode
                    ? !formData.buktiPembayaran
                    : formData.waktuPembayaran === "sebelum" &&
                      !formData.buktiPembayaran
                }
                className={`w-full px-8 py-4 rounded-lg text-lg font-semibold transition-colors ${
                  (isPaymentMode && !formData.buktiPembayaran) ||
                  (!isPaymentMode &&
                    formData.waktuPembayaran === "sebelum" &&
                    !formData.buktiPembayaran)
                    ? "bg-gray-400 text-gray-600 cursor-not-allowed"
                    : "bg-[#22939e] text-white hover:bg-[#1a7480]"
                }`}
              >
                {isPaymentMode
                  ? !formData.buktiPembayaran
                    ? "Upload Bukti Pembayaran Dulu"
                    : "Simpan Pembayaran"
                  : formData.waktuPembayaran === "sebelum" &&
                    !formData.buktiPembayaran
                  ? "Upload Bukti Pembayaran Dulu"
                  : "Kirim Pesanan"}
              </button>
            </div>
            {/* Warning message for disabled button */}
            {((isPaymentMode && !formData.buktiPembayaran) ||
              (!isPaymentMode &&
                formData.waktuPembayaran === "sebelum" &&
                !formData.buktiPembayaran)) && (
              <div className="text-center mt-4">
                <p className="text-red-600 text-sm">
                  ⚠️ Silakan upload bukti pembayaran terlebih dahulu untuk
                  melanjutkan
                </p>
              </div>
            )}
          </form>
        </div>{" "}
      </section>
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
      )}{" "}
    </div>
  );
};

export default OrderForm;
