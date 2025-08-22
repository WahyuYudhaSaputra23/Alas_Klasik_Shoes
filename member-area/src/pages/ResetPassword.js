import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const tokenFromUrl = searchParams.get('token');
    if (tokenFromUrl) {
      setToken(tokenFromUrl.trim());
    } else {
      setError('Token reset password tidak ditemukan dalam URL');
    }
  }, [searchParams]);

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const toggleConfirmPasswordVisibility = () => {
    setShowConfirmPassword(!showConfirmPassword);
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setMessage('');

    // Validate password confirmation
    if (newPassword !== confirmPassword) {
      setError('Password dan konfirmasi password tidak cocok');
      setIsLoading(false);
      return;
    }

    // Validate password length
    if (newPassword.length < 6) {
      setError('Password minimal 6 karakter');
      setIsLoading(false);
      return;
    }

    if (!token) {
      setError('Token reset password tidak valid');
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/auth/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token: token,
          newPassword: newPassword
        }),
      });

     const data = await response.json();

if (response.ok && (data.status === 'success' || data.success === true)) {
  setMessage('Password berhasil direset! Silakan login dengan password baru Anda.');
  // Redirect to login after 3 seconds
  setTimeout(() => {
    navigate('/login');
  }, 3000);
} else {
  // === Pemetaan pesan error yang lebih spesifik ===
  const rawMsg = String(data?.message || '').toLowerCase();
  let friendlyMsg = data?.message || 'Gagal mereset password';

  // Kasus email/user tidak ditemukan
  if (
    response.status === 404 ||
    data?.code === 'EMAIL_NOT_FOUND' ||
    /email.*(not found|tidak ditemukan|tidak terdaftar)/i.test(rawMsg) ||
    /(user|pengguna).*(not found|tidak ditemukan|tidak terdaftar)/i.test(rawMsg)
  ) {
    friendlyMsg = 'Email tidak ditemukan atau tidak terdaftar';
  }
  // Kasus token tidak valid/kedaluwarsa
  else if (
    /token/i.test(rawMsg) &&
    /(invalid|tidak valid|expired|kedaluwarsa)/i.test(rawMsg)
  ) {
    friendlyMsg = 'Token reset tidak valid atau kedaluwarsa. Silakan minta tautan reset baru.';
  }

  // Tetap gunakan mekanisme catch yang ada
  throw new Error(friendlyMsg);
}
} catch (error) {
  console.error('Reset password error:', error);
  setError(error.message || 'Terjadi kesalahan saat mereset password');
} finally {
  setIsLoading(false);
}
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-blue-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="text-center mb-8">
            <img src="/logo.png" alt="Alas Klasik" className="h-16 w-auto mx-auto mb-4" />
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Reset Password</h2>
            <p className="text-gray-600">Masukkan password baru Anda</p>
          </div>

          {message && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg">
              {message}
            </div>
          )}

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
              {error}
            </div>
          )}

          <form onSubmit={handleResetPassword} className="space-y-6">
            <div>
              <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700 mb-2">
                Password Baru
              </label>
              <div className="relative">
                <input
                  id="newPassword"
                  type={showPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent transition duration-200"
                  placeholder="Masukkan password baru"
                  required
                  minLength={6}
                  disabled={isLoading || !token}
                />
                <button
                  type="button"
                  onClick={togglePasswordVisibility}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">
                Konfirmasi Password Baru
              </label>
              <div className="relative">
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent transition duration-200"
                  placeholder="Konfirmasi password baru"
                  required
                  minLength={6}
                  disabled={isLoading || !token}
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

            <button
              type="submit"
              disabled={isLoading || !token || !newPassword || !confirmPassword}
              className="w-full bg-[#5a57d4] text-white py-3 px-4 rounded-lg font-semibold hover:bg-[#4c49c7] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#5a57d4] transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Mereset Password...
                </div>
              ) : (
                'Reset Password'
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => navigate('/login')}
              className="text-[#22939e] hover:text-[#1a7a82] font-medium transition duration-200"
            >
              Kembali ke Login
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
