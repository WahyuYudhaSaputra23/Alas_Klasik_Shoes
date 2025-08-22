import React, { useState, useEffect } from "react";
import { User, Lock, Eye, EyeOff, Loader2, Camera, Upload } from "lucide-react";
import apiClient from "../utils/apiClient.js";
import { useAuth } from "../utils/authContext.js";
import { toast, confirm as niceConfirm } from "../utils/niceAlert.js";

const Pengaturan = () => {
  // Auth context
  const { user, isAuthenticated, updateUser } = useAuth();

  // API State
  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState(null);

  // State untuk form ubah kata sandi
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  // State untuk visibility password
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  // State untuk modal edit profile
  const [showEditModal, setShowEditModal] = useState(false);
  const [profileData, setProfileData] = useState({
    namaLengkap: user ? user.name : "Admin",
    email: user ? user.email : "admin@example.com",
    nomorTelepon: user ? user.phone : "+62 812 3456 789",
  });

  // --- Tambahan: simpan snapshot profil saat buka modal + helper bandingkan ---
  const [originalProfileData, setOriginalProfileData] = useState(null);

  // Normalisasi string agar perbandingan lebih adil (abaikan kapital & spasi ganda)
  const normalize = (s) =>
    (s ?? "").toString().toLowerCase().replace(/\s+/g, " ").trim();

  const isSameProfile = (a, b) =>
    normalize(a?.namaLengkap) === normalize(b?.namaLengkap) &&
    normalize(a?.email) === normalize(b?.email) &&
    normalize(a?.nomorTelepon) === normalize(b?.nomorTelepon);

  // State untuk profile photo upload
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false); // Get current profile photo URL
  const getProfilePhotoUrl = () => {
    if (previewUrl) {
      return previewUrl;
    }

    // Check for profile photo in multiple possible locations
    let profilePhoto = null;

    // Try different possible structures
    if (user?.user?.profile_photo) {
      profilePhoto = user.user.profile_photo;
    } else if (user?.profile_photo) {
      profilePhoto = user.profile_photo;
    } else if (user?.data?.profile_photo) {
      profilePhoto = user.data.profile_photo;
    }

    if (profilePhoto) {
      // Check if it's already a full URL (starts with http)
      if (profilePhoto.startsWith("http")) {
        return profilePhoto;
      }
      // Otherwise, construct the full URL
      const fullUrl = `${apiClient.baseURL}/uploads/profile-photos/${profilePhoto}`;
      return fullUrl;
    }
    return "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iOTYiIGhlaWdodD0iOTYiIHZpZXdCb3g9IjAgMCA5NiA5NiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9Ijk2IiBoZWlnaHQ9Ijk2IiBmaWxsPSIjZTVlN2ViIi8+CjxjaXJjbGUgY3g9IjQ4IiBjeT0iMzgiIHI9IjE0IiBmaWxsPSIjNmI3MjgwIi8+CjxwYXRoIGQ9Ik0yMCA3MmMwLTE1LjQ2NCAxMi41MzYtMjggMjgtMjhzMjggMTIuNTM2IDI4IDI4djEySDBWNzJ6IiBmaWxsPSIjNmI3MjgwIi8+Cjx0ZXh0IHg9IjQ4IiB5PSI5MCIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjEwIiBmaWxsPSIjNmI3MjgwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5VU0VSPC90ZXh0Pgo8L3N2Zz4K";
  };

  // Update profile data when user changes
  useEffect(() => {
    if (user) {
      setProfileData({
        namaLengkap: user.name || "Admin",
        email: user.email || "admin@example.com",
        nomorTelepon: user.phone || "+62 812 3456 789",
      });
    }
  }, [user]);

  const handlePasswordChange = (field, value) => {
    setPasswordData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const togglePasswordVisibility = (field) => {
    setShowPasswords((prev) => ({
      ...prev,
      [field]: !prev[field],
    }));
  };

  const handleSavePassword = async () => {
    // Trim biar spasi di awal/akhir tidak bikin lolos validasi
    const trimmed = {
      currentPassword: (passwordData.currentPassword || "").trim(),
      newPassword: (passwordData.newPassword || "").trim(),
      confirmPassword: (passwordData.confirmPassword || "").trim(),
    };

    // 1) Cek kolom kosong
    const missing = [];
    if (!trimmed.currentPassword) missing.push("kata sandi saat ini");
    if (!trimmed.newPassword) missing.push("kata sandi baru");
    if (!trimmed.confirmPassword) missing.push("konfirmasi kata sandi");

    if (missing.length > 0) {
      // format "A, B, dan C"
      const list = missing.join(", ").replace(/, ([^,]*)$/, " dan $1");
      toast.warning(`Harap isi ${list}.`);
      return;
    }

    // Validasi lama yang sudah ada
    if (trimmed.newPassword !== trimmed.confirmPassword) {
      toast.warning("Kata sandi baru dan konfirmasi tidak cocok!");
      return;
    }

    if (trimmed.newPassword.length < 6) {
      toast.warning("Kata sandi baru minimal 6 karakter!");
      return;
    }

    try {
      setUpdating(true);
      setError(null);

      const response = await apiClient.changePassword(
        {
          currentPassword: trimmed.currentPassword,
          newPassword: trimmed.newPassword,
        },
        {
          // Anggap < 500 itu "berhasil" sehingga tidak masuk response-interceptor error (yang auto-logout)
          validateStatus: (status) => status >= 200 && status < 500,
          // Opsi tambahan kalau kamu tambahkan whitelist di interceptor (langkah #2)
          headers: { "X-Suppress-Auth-Logout": "1" },
        }
      );

      // 2) Deteksi 'current password' salah dari response server
      const httpStatus =
        response?.status ?? response?.httpStatus ?? response?.statusCode;
      const respMsg = response?.message || response?.data?.message || "";
      const incorrectCurrPw =
        response?.code === "INCORRECT_CURRENT_PASSWORD" ||
        response?.errorCode === "INCORRECT_CURRENT_PASSWORD" ||
        /current password.*(incorrect|wrong|invalid)|kata sandi saat ini.*(salah|tidak benar)/i.test(
          respMsg
        );

      if (response?.status === "success") {
        // 3) Sukses
        toast.success("Kata sandi berhasil diubah!");
        setPasswordData({
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        });
      } else if (
        incorrectCurrPw ||
        (httpStatus >= 400 &&
          httpStatus < 500 &&
          !/expired|unauth|token/i.test(respMsg))
      ) {
        toast.error("Kata sandi saat ini yang dimasukkan salah.");
      } else if (httpStatus === 401 || /expired|unauth|token/i.test(respMsg)) {
        toast.error("Sesi Anda kedaluwarsa. Silakan masuk kembali.");
      } else {
        throw new Error(respMsg || "Gagal mengubah kata sandi");
      }
    } catch (error) {
      console.error("Failed to update password:", error);

      // Cadangan: deteksi dari error HTTP (mis. Axios) bila server mengembalikan status/teks berbeda
      const serverMessage =
        error?.response?.data?.message || error?.message || "";

      if (
        /current password.*(incorrect|wrong|invalid)|kata sandi saat ini.*(salah|tidak benar)/i.test(
          serverMessage
        )
      ) {
        toast.error("Kata sandi saat ini yang dimasukkan salah.");
      } else {
        toast.error("Gagal mengubah kata sandi: " + serverMessage);
      }
    } finally {
      setUpdating(false);
    }
  };

  const handleEditProfile = () => {
    setOriginalProfileData({
      namaLengkap: profileData.namaLengkap,
      email: profileData.email,
      nomorTelepon: profileData.nomorTelepon,
    });
    setShowEditModal(true);
  };
  const handleSaveProfile = async () => {
    try {
      setUpdating(true);
      setError(null);

      // --- Tambahan: deteksi tanpa perubahan ---
      // Pakai snapshot jika ada; fallback ke data user context jika snapshot belum ada
      const baseline = originalProfileData ?? {
        namaLengkap: user?.name ?? "",
        email: user?.email ?? "",
        nomorTelepon: user?.phone ?? "",
      };

      if (isSameProfile(baseline, profileData)) {
        // Pakai salah satu: toast atau alert (keduanya valid)
        toast.warning("Tidak ada perubahan yang diperbarui.");
        // alert("Tidak ada perubahan yang diperbarui."); // opsi lain
        setUpdating(false);
        return;
      }

      const response = await apiClient.updateProfile({
        name: profileData.namaLengkap,
        email: profileData.email,
        phone: profileData.nomorTelepon,
      });

      if (response.status === "success") {
        toast.success("Profil berhasil diperbarui!");

        // Update user data in context
        const updatedUser = {
          ...user,
          name: profileData.namaLengkap,
          email: profileData.email,
          phone: profileData.nomorTelepon,
        };
        updateUser(updatedUser);

        setShowEditModal(false);
      } else {
        throw new Error(response.message || "Gagal memperbarui profil");
      }
    } catch (error) {
      console.error("Failed to update profile:", error);
      toast.error("Gagal memperbarui profil: " + error.message);
    } finally {
      setUpdating(false);
    }
  };
  const handleProfileChange = (field, value) => {
    setProfileData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // Handle profile photo selection
  const handlePhotoSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith("image/")) {
        toast.warning("Hanya file dengan format gambar yang diperbolehkan!");
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.warning("Ukuran file maksimal 5MB!");
        return;
      }

      setSelectedFile(file);

      // Create preview URL
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreviewUrl(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  }; // Handle profile photo upload
  const handlePhotoUpload = async () => {
    if (!selectedFile) return;

    try {
      setUploadingPhoto(true);
      setError(null);

      console.log("📤 Uploading photo...");
      const response = await apiClient.uploadProfilePhoto(selectedFile);
      console.log("📥 Upload response:", response);

      if (response.status === "success") {
        console.log("📸 New profile photo URL:", response.data.profile_photo);

        // Force refresh user data from server
        console.log("🔄 Refreshing user data from server...");
        const currentUserResponse = await apiClient.getCurrentUser();
        console.log("👤 Fresh user data from server:", currentUserResponse);

        if (currentUserResponse.status === "success") {
          console.log("🔄 Updating user context with fresh data...");
          // Update user data in context with fresh data from server
          updateUser(currentUserResponse.data);

          // Update local profile data to match server data
          setProfileData({
            namaLengkap: currentUserResponse.data.name || "",
            email: currentUserResponse.data.email || "",
            nomorTelepon: currentUserResponse.data.phone || "",
          });

          console.log("✅ User data refreshed successfully");
          toast.success("Foto profil berhasil diperbarui!");
        }

        // Reset file selection and preview
        setSelectedFile(null);
        setPreviewUrl(null);

        // Force re-render by updating a state
        setUploadingPhoto(false);
      } else {
        throw new Error(response.message || "Gagal mengunggah foto profil");
      }
    } catch (error) {
      console.error("❌ Failed to upload profile photo:", error);
      toast.error("Gagal mengunggah foto profil: " + error.message);
    } finally {
      setUploadingPhoto(false);
    }
  };

  // Reset photo selection
  const handlePhotoCancelUpload = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
  };
  return React.createElement(
    "div",
    {
      className: "p-6 space-y-6",
    },
    [
      // Bagian Informasi Profil
      React.createElement(
        "div",
        {
          key: "profile-section",
          className: "bg-white rounded-lg shadow-md p-6",
        },
        [
          React.createElement(
            "h2",
            {
              key: "profile-title",
              className: "text-xl font-semibold text-gray-900 mb-6",
            },
            "Informasi Profil"
          ),

          React.createElement(
            "div",
            {
              key: "profile-content",
              className:
                "flex flex-col md:flex-row items-start md:items-center gap-6",
            },
            [
              // Avatar (View Only - No Upload Controls)
              React.createElement(
                "div",
                {
                  key: "avatar-section",
                  className: "flex-shrink-0",
                },
                [
                  React.createElement("img", {
                    key: "avatar-img",
                    src: getProfilePhotoUrl(),
                    alt: "Avatar",
                    className:
                      "w-24 h-24 rounded-full object-cover border-4 border-gray-200",
                    onError: (e) => {
                      e.target.src =
                        "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iOTYiIGhlaWdodD0iOTYiIHZpZXdCb3g9IjAgMCA5NiA5NiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9Ijk2IiBoZWlnaHQ9Ijk2IiBmaWxsPSIjZTVlN2ViIi8+CjxjaXJjbGUgY3g9IjQ4IiBjeT0iMzgiIHI9IjE0IiBmaWxsPSIjNmI3MjgwIi8+CjxwYXRoIGQ9Ik0yMCA3MmMwLTE1LjQ2NCAxMi41MzYtMjggMjgtMjhzMjggMTIuNTM2IDI4IDI4djEySDBWNzJ6IiBmaWxsPSIjNmI3MjgwIi8+Cjx0ZXh0IHg9IjQ4IiB5PSI5MCIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjEwIiBmaWxsPSIjNmI3MjgwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5VU0VSPC90ZXh0Pgo8L3N2Zz4K";
                    },
                  }),
                ]
              ),

              // Informasi Teks
              React.createElement(
                "div",
                {
                  key: "profile-info",
                  className: "flex-1 space-y-1",
                },
                [
                  React.createElement(
                    "div",
                    {
                      key: "name-info",
                      className: "flex items-center gap-2",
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
                        profileData.namaLengkap
                      ),
                    ]
                  ),
                  React.createElement(
                    "div",
                    {
                      key: "email-info",
                      className: "flex items-center gap-2",
                    },
                    [
                      React.createElement(
                        "span",
                        {
                          key: "email-label",
                          className: "font-semibold text-gray-700",
                        },
                        "Email:"
                      ),
                      React.createElement(
                        "span",
                        {
                          key: "email-value",
                          className: "text-gray-900",
                        },
                        profileData.email
                      ),
                    ]
                  ),
                  React.createElement(
                    "div",
                    {
                      key: "phone-info",
                      className: "flex items-center gap-2",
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
                        profileData.nomorTelepon
                      ),
                    ]
                  ),
                ]
              ),

              // Tombol Edit Profile
              React.createElement(
                "div",
                {
                  key: "edit-button-section",
                  className: "flex-shrink-0",
                },
                [
                  React.createElement(
                    "button",
                    {
                      key: "edit-button",
                      onClick: handleEditProfile,
                      disabled: updating,
                      className:
                        "bg-[#22939e] box-border rounded font-sans text-white text-sm focus:outline-none leading-tight font-bold px-4 py-2 hover:bg-[#1a7480] transition-colors disabled:opacity-50",
                    },
                    updating
                      ? [
                          React.createElement(Loader2, {
                            key: "edit-loader",
                            className: "animate-spin mr-2",
                            size: 16,
                          }),
                          "Menyimpan...",
                        ]
                      : "Edit Profile"
                  ),
                ]
              ),
            ]
          ),
        ]
      ),

      // Bagian Ubah Kata Sandi
      React.createElement(
        "div",
        {
          key: "password-section",
          className: "bg-white rounded-lg shadow-md p-6",
        },
        [
          React.createElement(
            "h2",
            {
              key: "password-title",
              className: "text-xl font-semibold text-gray-900 mb-6",
            },
            "Ubah Kata Sandi"
          ),

          React.createElement(
            "div",
            {
              key: "password-form",
              className: "space-y-4 max-w-md",
            },
            [
              // Input Kata Sandi Saat Ini
              React.createElement(
                "div",
                {
                  key: "current-password-field",
                },
                [
                  React.createElement(
                    "label",
                    {
                      key: "current-password-label",
                      className: "block text-sm font-medium text-gray-700 mb-2",
                    },
                    "Kata Sandi Saat Ini"
                  ),
                  React.createElement(
                    "div",
                    {
                      key: "current-password-input-wrapper",
                      className: "relative",
                    },
                    [
                      React.createElement("input", {
                        key: "current-password-input",
                        type: showPasswords.current ? "text" : "password",
                        value: passwordData.currentPassword,
                        onChange: (e) =>
                          handlePasswordChange(
                            "currentPassword",
                            e.target.value
                          ),
                        placeholder: "Masukkan kata sandi saat ini",
                        className:
                          "w-full border border-gray-300 rounded p-2 pr-10 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none",
                      }),
                      React.createElement(
                        "button",
                        {
                          key: "current-password-toggle",
                          type: "button",
                          onClick: () => togglePasswordVisibility("current"),
                          className:
                            "absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600",
                        },
                        showPasswords.current
                          ? React.createElement(EyeOff, { size: 16 })
                          : React.createElement(Eye, { size: 16 })
                      ),
                    ]
                  ),
                ]
              ),

              // Input Kata Sandi Baru
              React.createElement(
                "div",
                {
                  key: "new-password-field",
                },
                [
                  React.createElement(
                    "label",
                    {
                      key: "new-password-label",
                      className: "block text-sm font-medium text-gray-700 mb-2",
                    },
                    "Kata Sandi Baru"
                  ),
                  React.createElement(
                    "div",
                    {
                      key: "new-password-input-wrapper",
                      className: "relative",
                    },
                    [
                      React.createElement("input", {
                        key: "new-password-input",
                        type: showPasswords.new ? "text" : "password",
                        value: passwordData.newPassword,
                        onChange: (e) =>
                          handlePasswordChange("newPassword", e.target.value),
                        placeholder: "Masukkan kata sandi baru",
                        className:
                          "w-full border border-gray-300 rounded p-2 pr-10 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none",
                      }),
                      React.createElement(
                        "button",
                        {
                          key: "new-password-toggle",
                          type: "button",
                          onClick: () => togglePasswordVisibility("new"),
                          className:
                            "absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600",
                        },
                        showPasswords.new
                          ? React.createElement(EyeOff, { size: 16 })
                          : React.createElement(Eye, { size: 16 })
                      ),
                    ]
                  ),
                ]
              ),

              // Input Konfirmasi Kata Sandi
              React.createElement(
                "div",
                {
                  key: "confirm-password-field",
                },
                [
                  React.createElement(
                    "label",
                    {
                      key: "confirm-password-label",
                      className: "block text-sm font-medium text-gray-700 mb-2",
                    },
                    "Konfirmasi Kata Sandi"
                  ),
                  React.createElement(
                    "div",
                    {
                      key: "confirm-password-input-wrapper",
                      className: "relative",
                    },
                    [
                      React.createElement("input", {
                        key: "confirm-password-input",
                        type: showPasswords.confirm ? "text" : "password",
                        value: passwordData.confirmPassword,
                        onChange: (e) =>
                          handlePasswordChange(
                            "confirmPassword",
                            e.target.value
                          ),
                        placeholder: "Konfirmasi kata sandi baru",
                        className:
                          "w-full border border-gray-300 rounded p-2 pr-10 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none",
                      }),
                      React.createElement(
                        "button",
                        {
                          key: "confirm-password-toggle",
                          type: "button",
                          onClick: () => togglePasswordVisibility("confirm"),
                          className:
                            "absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600",
                        },
                        showPasswords.confirm
                          ? React.createElement(EyeOff, { size: 16 })
                          : React.createElement(Eye, { size: 16 })
                      ),
                    ]
                  ),
                ]
              ),

              // Tombol Simpan
              React.createElement(
                "div",
                {
                  key: "save-password-section",
                  className: "flex justify-end pt-4",
                },
                [
                  React.createElement(
                    "button",
                    {
                      key: "save-password-button",
                      onClick: handleSavePassword,
                      disabled: updating,
                      className:
                        "bg-[#1caf55] box-border rounded font-sans text-white text-sm focus:outline-none leading-tight font-bold px-4 py-2 hover:bg-[#17a850] transition-colors disabled:opacity-50",
                    },
                    updating
                      ? [
                          React.createElement(Loader2, {
                            key: "save-loader",
                            className: "animate-spin mr-2",
                            size: 16,
                          }),
                          "Menyimpan...",
                        ]
                      : "Simpan"
                  ),
                ]
              ),
            ]
          ),
        ]
      ),

      // Modal Edit Profile
      showEditModal &&
        React.createElement(
          "div",
          {
            key: "edit-modal",
            className:
              "fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50",
          },
          [
            React.createElement(
              "div",
              {
                key: "modal-content",
                className:
                  "bg-white rounded-lg shadow-xl p-6 w-full max-w-md mx-4",
              },
              [
                React.createElement(
                  "h3",
                  {
                    key: "modal-title",
                    className: "text-lg font-semibold text-gray-900 mb-4",
                  },
                  "Ubah Akun Admin"
                ),
                React.createElement(
                  "div",
                  {
                    key: "modal-form",
                    className: "space-y-4",
                  },
                  [
                    // Profile Photo Section
                    React.createElement(
                      "div",
                      {
                        key: "modal-photo-section",
                        className: "flex flex-col items-center space-y-3",
                      },
                      [
                        React.createElement(
                          "div",
                          {
                            key: "modal-avatar-container",
                            className: "relative group",
                          },
                          [
                            React.createElement("img", {
                              key: "modal-avatar-img",
                              src: getProfilePhotoUrl(),
                              alt: "Profile Photo",
                              className:
                                "w-20 h-20 rounded-full object-cover border-4 border-gray-200",
                              onError: (e) => {
                                e.target.src =
                                  "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAiIGhlaWdodD0iODAiIHZpZXdCb3g9IjAgMCA4MCA4MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjgwIiBoZWlnaHQ9IjgwIiBmaWxsPSIjZTVlN2ViIi8+CjxjaXJjbGUgY3g9IjQwIiBjeT0iMzIiIHI9IjEyIiBmaWxsPSIjNmI3MjgwIi8+CjxwYXRoIGQ9Ik0xNiA2NGMwLTEzLjI1NSAxMC43NDUtMjQgMjQtMjRzMjQgMTAuNzQ1IDI0IDI0djEwSDE2VjY0eiIgZmlsbD0iIzZiNzI4MCIvPgo8dGV4dCB4PSI0MCIgeT0iNzYiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSI4IiBmaWxsPSIjNmI3MjgwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5VU0VSPC90ZXh0Pgo8L3N2Zz4K";
                              },
                            }),

                            React.createElement(
                              "div",
                              {
                                key: "modal-camera-overlay",
                                className:
                                  "absolute inset-0 rounded-full bg-black bg-opacity-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer",
                              },
                              [
                                React.createElement("input", {
                                  key: "modal-photo-input",
                                  type: "file",
                                  accept: "image/*",
                                  onChange: handlePhotoSelect,
                                  className:
                                    "absolute inset-0 w-full h-full opacity-0 cursor-pointer",
                                }),
                                React.createElement(Camera, {
                                  key: "modal-camera-icon",
                                  className: "text-white",
                                  size: 16,
                                }),
                              ]
                            ),
                          ]
                        ),

                        // Photo upload controls in modal
                        selectedFile &&
                          React.createElement(
                            "div",
                            {
                              key: "modal-upload-controls",
                              className: "flex gap-2",
                            },
                            [
                              React.createElement(
                                "button",
                                {
                                  key: "modal-upload-button",
                                  onClick: handlePhotoUpload,
                                  disabled: uploadingPhoto,
                                  className:
                                    "bg-[#1caf55] text-white rounded px-3 py-1 text-xs font-medium hover:bg-[#17a850] transition-colors disabled:opacity-50 flex items-center gap-1",
                                },
                                uploadingPhoto
                                  ? [
                                      React.createElement(Loader2, {
                                        key: "modal-upload-loader",
                                        className: "animate-spin",
                                        size: 12,
                                      }),
                                      "Upload",
                                    ]
                                  : [
                                      React.createElement(Upload, {
                                        key: "modal-upload-icon",
                                        size: 12,
                                      }),
                                      "Upload",
                                    ]
                              ),
                              React.createElement(
                                "button",
                                {
                                  key: "modal-cancel-upload",
                                  onClick: handlePhotoCancelUpload,
                                  disabled: uploadingPhoto,
                                  className:
                                    "bg-gray-500 text-white rounded px-3 py-1 text-xs font-medium hover:bg-gray-600 transition-colors disabled:opacity-50",
                                },
                                "Batal"
                              ),
                            ]
                          ),
                      ]
                    ),

                    // Input Nama Lengkap
                    React.createElement(
                      "div",
                      {
                        key: "modal-name-field",
                      },
                      [
                        React.createElement(
                          "label",
                          {
                            key: "modal-name-label",
                            className:
                              "block text-sm font-medium text-gray-700 mb-2",
                          },
                          "Nama Lengkap"
                        ),
                        React.createElement("input", {
                          key: "modal-name-input",
                          type: "text",
                          value: profileData.namaLengkap,
                          onChange: (e) =>
                            handleProfileChange("namaLengkap", e.target.value),
                          className:
                            "w-full border border-gray-300 rounded p-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none",
                        }),
                      ]
                    ),

                    // Input Email
                    React.createElement(
                      "div",
                      {
                        key: "modal-email-field",
                      },
                      [
                        React.createElement(
                          "label",
                          {
                            key: "modal-email-label",
                            className:
                              "block text-sm font-medium text-gray-700 mb-2",
                          },
                          "Email"
                        ),
                        React.createElement("input", {
                          key: "modal-email-input",
                          type: "email",
                          value: profileData.email,
                          onChange: (e) =>
                            handleProfileChange("email", e.target.value),
                          className:
                            "w-full border border-gray-300 rounded p-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none",
                        }),
                      ]
                    ),

                    // Input Nomor Telepon
                    React.createElement(
                      "div",
                      {
                        key: "modal-phone-field",
                      },
                      [
                        React.createElement(
                          "label",
                          {
                            key: "modal-phone-label",
                            className:
                              "block text-sm font-medium text-gray-700 mb-2",
                          },
                          "Nomor Telepon"
                        ),
                        React.createElement("input", {
                          key: "modal-phone-input",
                          type: "tel",
                          value: profileData.nomorTelepon,
                          onChange: (e) =>
                            handleProfileChange("nomorTelepon", e.target.value),
                          className:
                            "w-full border border-gray-300 rounded p-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none",
                        }),
                      ]
                    ),
                  ]
                ),

                // Tombol Modal
                React.createElement(
                  "div",
                  {
                    key: "modal-buttons",
                    className: "flex justify-end gap-2 mt-6",
                  },
                  [
                    React.createElement(
                      "button",
                      {
                        key: "modal-cancel-button",
                        onClick: () => setShowEditModal(false),
                        disabled: updating,
                        className:
                          "bg-[#ff3b30] text-white rounded px-4 py-2 text-sm font-medium hover:bg-gray-600 transition-colors disabled:opacity-50",
                      },
                      "Batal"
                    ),
                    React.createElement(
                      "button",
                      {
                        key: "modal-save-button",
                        onClick: handleSaveProfile,
                        disabled: updating,
                        className:
                          "bg-[#22939e] text-white rounded px-4 py-2 text-sm font-medium hover:bg-[#1a7480] transition-colors disabled:opacity-50",
                      },
                      updating
                        ? [
                            React.createElement(Loader2, {
                              key: "modal-save-loader",
                              className: "animate-spin mr-2",
                              size: 16,
                            }),
                            "Menyimpan...",
                          ]
                        : "Simpan"
                    ),
                  ]
                ),
              ]
            ),
          ]
        ),
    ]
  );
};

export default Pengaturan;
