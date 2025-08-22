import React, { useState, useEffect } from 'react';
import { User, Lock, Eye, EyeOff } from 'lucide-react';
import apiClient from '../utils/apiClient';

const Profile = ({ user, onUpdateProfile }) => {
  const [formData, setFormData] = useState({
    namaLengkap: '',
    alamatEmail: '',
    nomorTelepon: '',
    alamat: ''
  });

  const [passwordData, setPasswordData] = useState({
    kataSandiLama: '',
    kataSandiBaru: '',
    konfirmasiKataSandi: ''
  });

  const [showPasswords, setShowPasswords] = useState({
    kataSandiLama: false,
    kataSandiBaru: false,
    konfirmasiKataSandi: false
  });

  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);  const [originalData, setOriginalData] = useState({});

  // Load user profile data on component mount
  useEffect(() => {
    fetchUserProfile();
  }, []);

  const fetchUserProfile = async () => {
    try {
      setLoading(true);
      const response = await apiClient.getMyProfile();
      
      if (response.status === 'success') {
        const userData = response.data.user;
        const profileData = {
          namaLengkap: userData.name || '',
          alamatEmail: userData.email || '',
          nomorTelepon: userData.phone || '',
          alamat: userData.address || ''
        };
        
        setFormData(profileData);
        setOriginalData(profileData);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      setMessage('Gagal memuat data profil: ' + error.message);
      setTimeout(() => setMessage(''), 5000);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const togglePasswordVisibility = (field) => {
    setShowPasswords(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
  };
  const handleSaveProfile = async () => {
    if (updating) return;
    
    try {
      setUpdating(true);
      
      const updateData = {
        name: formData.namaLengkap,
        email: formData.alamatEmail,
        phone: formData.nomorTelepon,
        address: formData.alamat
      };
      
      const response = await apiClient.updateMyProfile(updateData);
      
      if (response.status === 'success') {
        setMessage('Profil berhasil diperbarui!');
        setOriginalData(formData);
        
        // Update parent component if callback provided
        if (onUpdateProfile) {
          onUpdateProfile(formData);
        }
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      setMessage('Gagal memperbarui profil: ' + error.message);
    } finally {
      setUpdating(false);
      setTimeout(() => setMessage(''), 5000);
    }
  };

  const handleChangePassword = async () => {
    if (changingPassword) return;
    
    if (passwordData.kataSandiBaru !== passwordData.konfirmasiKataSandi) {
      setMessage('Konfirmasi kata sandi tidak cocok!');
      setTimeout(() => setMessage(''), 3000);
      return;
    }
    
    if (passwordData.kataSandiBaru.length < 6) {
      setMessage('Kata sandi baru minimal 6 karakter!');
      setTimeout(() => setMessage(''), 3000);
      return;
    }

    if (!passwordData.kataSandiLama) {
      setMessage('Kata sandi saat ini harus diisi!');
      setTimeout(() => setMessage(''), 3000);
      return;
    }

    try {
      setChangingPassword(true);
      
      const passwordChangeData = {
        currentPassword: passwordData.kataSandiLama,
        newPassword: passwordData.kataSandiBaru
      };
      
      const response = await apiClient.changeMyPassword(passwordChangeData);
      
      if (response.status === 'success') {
        setMessage('Kata sandi berhasil diubah!');
        setPasswordData({
          kataSandiLama: '',
          kataSandiBaru: '',
          konfirmasiKataSandi: ''
        });
      }
    } catch (error) {
      console.error('Error changing password:', error);
      setMessage('Gagal mengubah kata sandi: ' + error.message);
    } finally {
      setChangingPassword(false);
      setTimeout(() => setMessage(''), 5000);
    }
  };

  const handleReset = () => {
    setFormData({ ...originalData });
    setPasswordData({
      kataSandiLama: '',
      kataSandiBaru: '',
      konfirmasiKataSandi: ''
    });
    setMessage('Data berhasil direset!');
    setTimeout(() => setMessage(''), 3000);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Profil Saya</h1>
        </div>        {/* Success/Error Message */}
        {message && (
          <div className={`mb-6 p-4 rounded-md ${
            message.includes('berhasil') 
              ? 'bg-green-50 border border-green-200 text-green-700' 
              : 'bg-red-50 border border-red-200 text-red-700'
          }`}>
            {message}
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="flex justify-center items-center min-h-[400px]">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#22939e] mx-auto mb-4"></div>
              <p className="text-gray-600">Memuat data profil...</p>
            </div>
          </div>
        )}

        {/* Profile Content */}
        {!loading && (
          <>
        {/* Personal Information Row */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center mb-6">
            <User className="w-5 h-5 text-gray-500 mr-2" />
            <h2 className="text-lg font-medium text-gray-900">Informasi Pribadi</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Nama Lengkap */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nama Lengkap
              </label>
              <input
                type="text"
                name="namaLengkap"
                value={formData.namaLengkap}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#22939e] focus:border-transparent"
                placeholder="Masukkan nama lengkap"
              />
            </div>

            {/* Alamat Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Alamat Email
              </label>
              <input
                type="email"
                name="alamatEmail"
                value={formData.alamatEmail}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#22939e] focus:border-transparent"
                placeholder="Masukkan alamat email"
              />
            </div>

            {/* Nomor Telepon */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nomor Telepon
              </label>
              <input
                type="tel"
                name="nomorTelepon"
                value={formData.nomorTelepon}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#22939e] focus:border-transparent"
                placeholder="Masukkan nomor telepon"
              />
            </div>

            {/* Alamat */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Alamat
              </label>
              <input
                type="text"
                name="alamat"
                value={formData.alamat}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#22939e] focus:border-transparent"
                placeholder="Masukkan alamat lengkap"
              />
            </div>
          </div>          {/* Save Profile Button */}
          <div className="mt-6 flex justify-end space-x-4">
            <button
              onClick={handleReset}
              disabled={updating}
              className="bg-red-500 hover:bg-red-600 text-white font-medium py-2 px-6 rounded-md transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Batal
            </button>
            <button
              onClick={handleSaveProfile}
              disabled={updating}
              className="bg-green-500 hover:bg-green-600 text-white font-medium py-2 px-6 rounded-md transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {updating ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Menyimpan...
                </>
              ) : (
                'Simpan Perubahan'
              )}
            </button>
          </div>
        </div>

        {/* Password Settings Row */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center mb-6">
            <Lock className="w-5 h-5 text-gray-500 mr-2" />
            <h2 className="text-lg font-medium text-gray-900">Ubah Kata Sandi</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Kata Sandi Lama */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Kata Sandi Saat Ini
              </label>
              <div className="relative">
                <input
                  type={showPasswords.kataSandiLama ? "text" : "password"}
                  name="kataSandiLama"
                  value={passwordData.kataSandiLama}
                  onChange={handlePasswordChange}
                  className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#22939e] focus:border-transparent"
                  placeholder="Masukkan kata sandi lama"
                />
                <button
                  type="button"
                  onClick={() => togglePasswordVisibility('kataSandiLama')}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPasswords.kataSandiLama ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            {/* Kata Sandi Baru */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Kata Sandi Baru
              </label>
              <div className="relative">
                <input
                  type={showPasswords.kataSandiBaru ? "text" : "password"}
                  name="kataSandiBaru"
                  value={passwordData.kataSandiBaru}
                  onChange={handlePasswordChange}
                  className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#22939e] focus:border-transparent"
                  placeholder="Masukkan kata sandi baru"
                />
                <button
                  type="button"
                  onClick={() => togglePasswordVisibility('kataSandiBaru')}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPasswords.kataSandiBaru ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            {/* Konfirmasi Kata Sandi */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Konfirmasi Kata Sandi Baru
              </label>
              <div className="relative">
                <input
                  type={showPasswords.konfirmasiKataSandi ? "text" : "password"}
                  name="konfirmasiKataSandi"
                  value={passwordData.konfirmasiKataSandi}
                  onChange={handlePasswordChange}
                  className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#22939e] focus:border-transparent"
                  placeholder="Konfirmasi kata sandi baru"
                />
                <button
                  type="button"
                  onClick={() => togglePasswordVisibility('konfirmasiKataSandi')}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPasswords.konfirmasiKataSandi ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>
          </div>          {/* Password Change Button */}
          <div className="mt-6">
            <button
              onClick={handleChangePassword}
              disabled={changingPassword}
              className="bg-blue-500 hover:bg-blue-600 text-white font-medium py-2 px-4 rounded-md transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {changingPassword ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Mengubah...
                </>
              ) : (
                'Simpan Kata Sandi'
              )}
            </button>
          </div>        </div>
        </>
        )}
      </div>
    </div>
  );
};

export default Profile;