import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, User, Mail, Phone, Lock } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import apiClient from '../utils/apiClient';

const Login = ({ onLogin }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState('masuk');

  // Check if user came from register button
  useEffect(() => {
    if (location.state?.activeTab === 'daftar') {
      setActiveTab('daftar');
    }
  }, [location]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
    // Register form state
  const [registerData, setRegisterData] = useState({
    namaLengkap: '',
    email: '',
    nomorTelepon: '',
    alamat: '',
    password: '',
    confirmPassword: ''
  });

  // Reset password state
  const [resetEmail, setResetEmail] = useState('');
  const [resetStep, setResetStep] = useState('request'); // 'request' or 'success'
  const [resetMessage, setResetMessage] = useState('');const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    
    try {
      const result = await apiClient.login(email, password);
        if (result.success) {
        onLogin(true, result.user);
        // Redirect to home page after successful login
        navigate('/');
      } else {
        setError(result.error || 'Email atau kata sandi yang Anda masukkan salah. Silakan periksa kembali.');
        onLogin(false);
      }
    } catch (error) {
      console.error('Login error:', error);
      setError('Terjadi kesalahan saat login. Silakan coba lagi.');
      onLogin(false);
    } finally {
      setIsLoading(false);
    }
  };
  const handleRegister = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    if (registerData.password !== registerData.confirmPassword) {
      setError('Password tidak sama!');
      setIsLoading(false);
      return;
    }

    try {      // Use real API registration
      const result = await apiClient.register({
        name: registerData.namaLengkap,
        email: registerData.email,
        password: registerData.password,
        phone: registerData.nomorTelepon,
        address: registerData.alamat || null // Include address field
      });if (result.success) {
        alert('Pendaftaran berhasil! Silakan login dengan akun yang baru dibuat.');        // Reset form and switch to login tab
        setRegisterData({
          namaLengkap: '',
          email: '',
          nomorTelepon: '',
          alamat: '',
          password: '',
          confirmPassword: ''
        });
        setActiveTab('masuk');
        setError('');
      } else {
        setError(result.error || 'Pendaftaran gagal. Silakan coba lagi.');
      }
    } catch (error) {
      console.error('Registration error:', error);
      setError('Terjadi kesalahan saat pendaftaran. Silakan coba lagi.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterChange = (e) => {
    const { name, value } = e.target;
    setRegisterData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Reset password function
  const handleRequestPasswordReset = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setResetMessage('');

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/auth/request-password-reset`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: resetEmail })
      });

      const data = await response.json();

      if (response.ok) {
        setResetMessage('Link reset password telah dikirim ke email Anda. Silakan cek email dan ikuti petunjuk yang diberikan.');
        setResetStep('success');
      } else {
        setError(data.message || 'Gagal mengirim email reset password');
      }
    } catch (error) {
      console.error('Reset password request error:', error);
      setError('Terjadi kesalahan saat mengirim permintaan reset password');
    } finally {
      setIsLoading(false);
    }
  };
  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const toggleConfirmPasswordVisibility = () => {
    setShowConfirmPassword(!showConfirmPassword);
  };
  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Sisi Kiri - Visual Background */}      <div 
        className="md:w-1/2 relative bg-cover bg-center bg-no-repeat flex items-center justify-center"        style={{
          backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.5)), url('/background.jpeg')`
        }}
      ><div className="text-center text-white px-8">
          {/* Logo */}
          <div className="mb-0">            <img 
              src="/logo.png" 
              alt="Alas Klasik Logo"
              className="w-24 h-24 md:w-[267px] md:h-[325px] mx-auto mb-0 object-contain"
            />          </div>          <h2 className="text-[36px] font-bold mb-6 -mt-4 md:-mt-18" style={{ fontFamily: 'Roboto, sans-serif' }}>
            WELCOME
          </h2>
          <p className="text-lg md:text-[18px] mb-4 max-w-md mx-auto"style={{ fontFamily: 'Roboto, sans-serif' }}>
            Jaga sepatu Anda tetap bersih dan terawat.
          </p>
          <p className="text-sm md:text-[18px] opacity-80  mx-auto"style={{ fontFamily: 'Roboto, sans-serif' }}>
            Daftar sekarang untuk menikmati layanan laundry sepatu kami yang terpercaya.
          </p>
        </div>
      </div>

      {/* Sisi Kanan - Form Login */}
      <div className="md:w-1/2 bg-[#294647] flex items-center justify-center p-8">
        <div className="w-full max-w-md">          {/* Card Login */}
          <div className="bg-white rounded-lg shadow-xl p-8">
            {/* Tab Navigation */}
            <div className="mb-6">
              <div className="flex bg-gray-100 rounded-lg p-1">                <button
                  onClick={() => setActiveTab('masuk')}
                  className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all duration-200 cursor-pointer ${
                    activeTab === 'masuk'
                      ? 'bg-white text-[#22939e] shadow-sm'
                      : 'text-gray-600 hover:text-gray-800'
                  }`}
                >
                  Masuk
                </button>
                <button
                  onClick={() => setActiveTab('daftar')}
                  className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all duration-200 cursor-pointer ${
                    activeTab === 'daftar'
                      ? 'bg-white text-[#22939e] shadow-sm'
                      : 'text-gray-600 hover:text-gray-800'
                  }`}
                >
                  Daftar
                </button>
              </div>
            </div>

            {/* Header */}
            <div className="mb-8">
              <p className="text-sm text-gray-600 mb-2">
              </p>
              <h3 className="text-3xl font-bold text-gray-800 mb-2">
                {activeTab === 'masuk' ? 'Masuk' : activeTab === 'daftar' ? 'Daftar' : 'Reset Password'}
              </h3>
              <p className="text-gray-500 text-sm">
                {activeTab === 'masuk' 
                  ? 'Masuk sekarang untuk mengakses layanan laundry sepatu Anda dan penawaran spesial lainnya.'
                  : activeTab === 'daftar'
                  ? "Daftar sekarang untuk mengakses layanan laundry sepatu dan penawaran menarik lainnya."
                  : "Masukkan email Anda untuk menerima link reset password."
                }
              </p>
            </div>            {/* Form */}
            {activeTab === 'masuk' ? (
              <form onSubmit={handleLogin} className="space-y-6">
                {/* Email Field */}
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                    Alamat Email
                  </label>                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Alamat email"
                    className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-[#5a57d4] focus:border-transparent outline-none transition-all placeholder:text-gray-400"
                    required
                  />
                </div>

                {/* Password Field */}
                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                    Kata Sandi
                  </label>
                  <div className="relative">                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Kata sandi"
                      className="w-full border border-gray-300 rounded-md p-3 pr-12 focus:ring-2 focus:ring-[#5a57d4] focus:border-transparent outline-none transition-all placeholder:text-gray-400"                      required
                    />
                    <button
                      type="button"
                      onClick={togglePasswordVisibility}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                  
                  {/* Forgot Password Link */}                  <div className="text-right mt-2">
                    <button 
                      type="button"
                      onClick={() => setActiveTab('reset')}
                      className="text-[#22939e] text-sm hover:underline transition-all cursor-pointer"
                    >
                      Lupa kata sandi?
                    </button>
                  </div>
                </div>

                {/* Error Message */}
                {error && (
                  <div className="text-[#ff3b30] text-sm text-center bg-red-50 p-3 rounded-md">
                    {error}
                  </div>
                )}                {/* Submit Button */}                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-[#5a57d4] text-white rounded-md py-3 font-bold hover:bg-[#4c49c7] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isLoading ? 'Memproses...' : 'Masuk'}
                </button>                {/* Register Link */}
                <div className="text-center mt-4">
                  <span className="text-gray-600 text-sm">Belum punya akun? </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('daftar')}
                    className="text-[#22939e] text-sm font-medium hover:underline transition-all cursor-pointer"
                  >
                    Daftar
                  </button>
                </div>
              </form>
            ) : activeTab === 'daftar' ? (
              <form onSubmit={handleRegister} className="space-y-6">
                {/* Nama Lengkap Field */}
                <div>
                  <label htmlFor="namaLengkap" className="block text-sm font-medium text-gray-700 mb-2">
                    Nama Lengkap
                  </label>                  <input
                    id="namaLengkap"
                    type="text"
                    name="namaLengkap"
                    value={registerData.namaLengkap}
                    onChange={handleRegisterChange}
                    placeholder="Masukkan nama lengkap Anda"
                    className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-[#5a57d4] focus:border-transparent outline-none transition-all placeholder:text-gray-400"
                    required
                  />
                </div>

                {/* Email Field */}
                <div>
                  <label htmlFor="registerEmail" className="block text-sm font-medium text-gray-700 mb-2">
                    Alamat Email
                  </label>                  <input
                    id="registerEmail"
                    type="email"
                    name="email"
                    value={registerData.email}
                    onChange={handleRegisterChange}
                    placeholder="Masukkan alamat email Anda"
                    className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-[#5a57d4] focus:border-transparent outline-none transition-all placeholder:text-gray-400"
                    required
                  />
                </div>                {/* Nomor Telepon Field */}
                <div>
                  <label htmlFor="nomorTelepon" className="block text-sm font-medium text-gray-700 mb-2">
                    Nomor Telepon
                  </label>                  <input
                    id="nomorTelepon"
                    type="tel"
                    name="nomorTelepon"
                    value={registerData.nomorTelepon}
                    onChange={handleRegisterChange}
                    placeholder="Masukkan nomor telepon Anda"
                    className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-[#5a57d4] focus:border-transparent outline-none transition-all placeholder:text-gray-400"
                    required
                  />
                </div>

                {/* Alamat Field */}
                <div>
                  <label htmlFor="alamat" className="block text-sm font-medium text-gray-700 mb-2">
                    Alamat
                  </label>
                  <textarea
                    id="alamat"
                    name="alamat"
                    value={registerData.alamat}
                    onChange={handleRegisterChange}
                    placeholder="Masukkan alamat Anda"
                    rows="1"
                    className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-[#5a57d4] focus:border-transparent outline-none transition-all placeholder:text-gray-400 resize-vertical"
                  />
                  
                </div>

                {/* Password Field */}
                <div>
                  <label htmlFor="registerPassword" className="block text-sm font-medium text-gray-700 mb-2">
                    Kata Sandi
                  </label>
                  <div className="relative">
                    <input
                      id="registerPassword"
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      value={registerData.password}
                      onChange={handleRegisterChange}                      placeholder="Masukkan kata sandi Anda"
                      className="w-full border border-gray-300 rounded-md p-3 pr-12 focus:ring-2 focus:ring-[#5a57d4] focus:border-transparent outline-none transition-all placeholder:text-gray-400"required
                    />
                    <button
                      type="button"
                      onClick={togglePasswordVisibility}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                </div>                {/* Confirm Password Field */}
                <div>
                  <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">
                    Konfirmasi kata sandi Anda
                  </label>
                  <div className="relative">
                    <input
                      id="confirmPassword"
                      type={showConfirmPassword ? 'text' : 'password'}
                      name="confirmPassword"
                      value={registerData.confirmPassword}
                      onChange={handleRegisterChange}                      placeholder="Konfirmasi kata sandi"
                      className="w-full border border-gray-300 rounded-md p-3 pr-12 focus:ring-2 focus:ring-[#5a57d4] focus:border-transparent outline-none transition-all placeholder:text-gray-400"
                      required
                    />
                    <button
                      type="button"
                      onClick={toggleConfirmPasswordVisibility}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 transition-colors cursor-pointer"
                    >
                      {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                </div>

                {/* Error Message */}
                {error && (
                  <div className="text-[#ff3b30] text-sm text-center bg-red-50 p-3 rounded-md">
                    {error}
                  </div>
                )}                {/* Submit Button */}                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-[#5a57d4] text-white rounded-md py-3 font-bold hover:bg-[#4c49c7] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isLoading ? 'Memproses...' : 'Daftar'}
                </button>                {/* Login Link */}
                <div className="text-center mt-4">
                  <span className="text-gray-600 text-sm">Sudah memiliki akun? </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('masuk')}
                    className="text-[#22939e] text-sm font-medium hover:underline transition-all cursor-pointer"
                  >
                    Masuk
                  </button>
                </div>
              </form>
            ) : activeTab === 'reset' ? (
              resetStep === 'success' ? (
                // Success message only - no form
                <div className="text-center space-y-6">
                  <div className="text-green-600 bg-green-50 p-6 rounded-lg border border-green-200">
                    <div className="flex items-center justify-center mb-4">
                      <svg className="w-12 h-12 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                      </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-green-800 mb-2">Email Berhasil Dikirim!</h3>
                    <p className="text-green-700">
                      {resetMessage}
                    </p>
                  </div>
                  
                  {/* Back to Login Link */}
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => setActiveTab('masuk')}
                      className="text-[#22939e] text-sm font-medium hover:underline transition-all cursor-pointer"
                    >
                      ← Kembali ke Login
                    </button>
                  </div>
                </div>
              ) : (
                // Form for requesting reset
                <form onSubmit={handleRequestPasswordReset} className="space-y-6">
                  {/* Email Field for Reset Request */}
                  <div>
                    <label htmlFor="resetEmail" className="block text-sm font-medium text-gray-700 mb-2">
                      Alamat Email
                    </label>
                    <input
                      id="resetEmail"
                      type="email"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="Masukkan alamat email Anda"
                      className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-[#5a57d4] focus:border-transparent outline-none transition-all placeholder:text-gray-400"
                      required
                    />
                  </div>

                  {/* Error Message */}
                  {error && (
                    <div className="text-[#ff3b30] text-sm text-center bg-red-50 p-3 rounded-md">
                      {error}
                    </div>
                  )}

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-[#5a57d4] text-white rounded-md py-3 font-bold hover:bg-[#4c49c7] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isLoading ? 'Memproses...' : 'Kirim Link Reset'}
                  </button>

                  {/* Back to Login Link */}
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => setActiveTab('masuk')}
                      className="text-[#22939e] text-sm font-medium hover:underline transition-all cursor-pointer"
                    >
                      ← Kembali ke Login
                    </button>
                  </div>
                </form>
              )
            ) : null}
          </div>
        </div>
      </div>
    </div>  );
};

export default Login;
