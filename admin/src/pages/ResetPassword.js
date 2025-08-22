import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';

const ResetPassword = () => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [token, setToken] = useState('');
  
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const urlToken = searchParams.get('token');
    if (!urlToken) {
      setError('Token reset password tidak valid atau telah kedaluwarsa.');
    } else {
      setToken(urlToken);
    }
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    if (password !== confirmPassword) {
      setError('Password dan konfirmasi password tidak cocok');
      setIsLoading(false);
      return;
    }

    if (password.length < 6) {
      setError('Password minimal 6 karakter');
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
          token,
          newPassword: password
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(true);
        setTimeout(() => {
          navigate('/login');
        }, 3000);
      } else {
        // Provide more specific error messages
        if (data.error) {
          if (data.error.includes('Token expired') || data.error.includes('expired')) {
            setError('Link reset password telah kedaluwarsa. Silakan request link baru.');
          } else if (data.error.includes('Invalid token') || data.error.includes('not found')) {
            setError('Link reset password tidak valid. Pastikan Anda menggunakan link terbaru dari email.');
          } else if (data.error.includes('weak password') || data.error.includes('Password')) {
            setError('Password terlalu lemah. Gunakan kombinasi huruf, angka, dan simbol minimal 6 karakter.');
          } else {
            setError(data.error);
          }
        } else {
          setError('Terjadi kesalahan saat reset password. Silakan coba lagi.');
        }
      }
    } catch (error) {
      console.error('Reset password error:', error);
      if (error.message.includes('Network Error') || error.message.includes('Failed to fetch')) {
        setError('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
      } else {
        setError('Gagal reset password. Silakan coba lagi.');
      }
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

  return React.createElement('div', { className: "min-h-screen flex flex-col md:flex-row" },
    // Sisi Kiri - Visual Background
    React.createElement('div', {
      className: "md:w-1/2 relative bg-cover bg-center bg-no-repeat flex items-center justify-center",
      style: {
        backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.5)), url('/background.jpeg')`
      }
    },
      React.createElement('div', { className: "text-center text-white px-8" },
        // Logo
        React.createElement('div', { className: "mb-0" },
          React.createElement('img', { 
            src: "/logo.png", 
            alt: "Alas Klasik Logo",
            className: "w-24 h-24 md:w-[267px] md:h-[325px] mx-auto mb-0 object-contain"
          })
        ),
        React.createElement('h2', { 
          className: "text-[36px] font-bold mb-6 -mt-4 md:-mt-20",
          style: { fontFamily: 'Roboto, sans-serif' }
        }, 'RESET PASSWORD'),
        React.createElement('p', { 
          className: "text-lg md:text-[18px] mb-4 max-w-md mx-auto",
          style: { fontFamily: 'Roboto, sans-serif' }
        }, 'Buat password baru untuk akun admin Anda.'),
        React.createElement('p', { 
          className: "text-sm md:text-[18px] opacity-80 mx-auto",
          style: { fontFamily: 'Roboto, sans-serif' }
        }, 'Pastikan password yang Anda buat aman dan mudah diingat.')
      )
    ),

    // Sisi Kanan - Form Reset Password
    React.createElement('div', { className: "md:w-1/2 bg-[#294647] flex items-center justify-center p-8" },
      React.createElement('div', { className: "w-full max-w-md" },
        // Card Reset Password
        React.createElement('div', { className: "bg-white rounded-lg shadow-xl p-8" },
          // Header
          React.createElement('div', { className: "mb-8" },
            React.createElement('p', { className: "text-sm text-gray-600 mb-2" }, 'Admin'),
            React.createElement('h3', { className: "text-3xl font-bold text-gray-800 mb-2" }, 'Reset Password'),
            React.createElement('p', { className: "text-gray-500 text-sm" },
              'Masukkan password baru untuk akun admin Anda.'
            )
          ),

          success ? 
            // Success Message
            React.createElement('div', { className: "text-center" },
              React.createElement('div', { 
                className: "text-green-700 bg-green-50 border border-green-200 p-4 rounded-md mb-4"
              }, 'Password berhasil direset! Anda akan diarahkan ke halaman login dalam beberapa detik.'),
              React.createElement('button', {
                onClick: () => navigate('/login'),
                className: "text-[#22939e] hover:underline transition-all cursor-pointer"
              }, 'Kembali ke Login')
            )
          :
            // Reset Password Form
            React.createElement('form', { onSubmit: handleSubmit, className: "space-y-6" },
              // New Password Field
              React.createElement('div', null,
                React.createElement('label', { 
                  htmlFor: "password", 
                  className: "block text-sm font-medium text-gray-700 mb-2" 
                }, 'Password Baru'),
                React.createElement('div', { className: "relative" },
                  React.createElement('input', {
                    id: "password",
                    type: showPassword ? 'text' : 'password',
                    value: password,
                    onChange: (e) => setPassword(e.target.value),
                    placeholder: "Masukkan password baru",
                    className: "w-full border border-gray-300 rounded-md p-3 pr-12 focus:ring-2 focus:ring-[#5a57d4] focus:border-transparent outline-none transition-all placeholder:text-gray-400",
                    required: true,
                    minLength: 6
                  }),
                  React.createElement('button', {
                    type: "button",
                    onClick: togglePasswordVisibility,
                    className: "absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 transition-colors cursor-pointer"
                  },
                    showPassword ? React.createElement(EyeOff, { size: 20 }) : React.createElement(Eye, { size: 20 })
                  )
                )
              ),

              // Confirm Password Field
              React.createElement('div', null,
                React.createElement('label', { 
                  htmlFor: "confirmPassword", 
                  className: "block text-sm font-medium text-gray-700 mb-2" 
                }, 'Konfirmasi Password'),
                React.createElement('div', { className: "relative" },
                  React.createElement('input', {
                    id: "confirmPassword",
                    type: showConfirmPassword ? 'text' : 'password',
                    value: confirmPassword,
                    onChange: (e) => setConfirmPassword(e.target.value),
                    placeholder: "Konfirmasi password baru",
                    className: "w-full border border-gray-300 rounded-md p-3 pr-12 focus:ring-2 focus:ring-[#5a57d4] focus:border-transparent outline-none transition-all placeholder:text-gray-400",
                    required: true,
                    minLength: 6
                  }),
                  React.createElement('button', {
                    type: "button",
                    onClick: toggleConfirmPasswordVisibility,
                    className: "absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 transition-colors cursor-pointer"
                  },
                    showConfirmPassword ? React.createElement(EyeOff, { size: 20 }) : React.createElement(Eye, { size: 20 })
                  )
                )
              ),

              // Error Message
              error && React.createElement('div', { 
                className: "text-[#ff3b30] text-sm text-center bg-red-50 p-3 rounded-md" 
              }, error),

              // Submit Button
              React.createElement('button', {
                type: "submit",
                disabled: isLoading || !token,
                className: "w-full bg-[#5a57d4] text-white rounded-md py-3 font-bold hover:bg-[#4c49c7] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              }, isLoading ? 'Memproses...' : 'Reset Password'),

              // Back to Login Link
              React.createElement('div', { className: "text-center mt-4" },
                React.createElement('button', {
                  type: "button",
                  onClick: () => navigate('/login'),
                  className: "text-[#22939e] text-sm hover:underline transition-all cursor-pointer bg-transparent border-none"
                }, 'Kembali ke Login')
              )
            )
        )
      )
    )
  );
};

export default ResetPassword;
