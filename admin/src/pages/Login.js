import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../utils/authContext.js';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showResetForm, setShowResetForm] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetMessage, setResetMessage] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(''); // Clear error first
    setIsLoading(true);

    try {
      // Use real API login
      const result = await login(email, password);
      
      if (result.success) {
        console.log('Login berhasil:', result.user);
        // Navigate to dashboard on successful login - don't stop loading here
        navigate('/dashboard', { replace: true });
      } else {
        // This shouldn't happen since authContext throws on failure
        setIsLoading(false);
        setError('Login gagal. Silakan coba lagi.');
      }
    } catch (error) {
      console.error('Login error:', error);
      
      // Critical: Stop loading immediately on error and set error
      setIsLoading(false);
      
      // Provide more specific error messages
      if (error.message) {
        // Check for specific error types
        if (error.message.includes('Incorrect email or password') ||
            error.message.includes('Invalid credentials') || 
            error.message.includes('Authentication failed') ||
            error.message.includes('User not found') ||
            error.message.includes('Invalid password') ||
            error.message.includes('HTTP error! status: 401')) {
          setError('Email atau kata sandi yang Anda masukkan salah. Silakan periksa kembali.');
        } else if (error.message.includes('Account not found')) {
          setError('Akun dengan email tersebut tidak ditemukan. Pastikan email sudah terdaftar.');
        } else if (error.message.includes('Account disabled')) {
          setError('Akun Anda telah dinonaktifkan. Silakan hubungi administrator.');
        } else if (error.message.includes('Network Error') || 
                   error.message.includes('Failed to fetch')) {
          setError('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
        } else if (error.message.includes('Too many requests') || 
                   error.message.includes('Too Many Requests')) {
          setError('Terlalu banyak percobaan login. Silakan tunggu beberapa saat dan coba lagi.');
        } else {
          setError(error.message);
        }
      } else {
        setError('Terjadi kesalahan saat login. Silakan coba lagi.');
      }
      
      // Force a small delay to ensure state updates are processed
      setTimeout(() => {
        console.log('Error set:', error.message);
        console.log('Loading set to false');
      }, 10);
    }
  };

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
        body: JSON.stringify({ email: resetEmail }),
      });

      const data = await response.json();

      if (response.ok) {
        setResetSuccess(true);
        setResetMessage('Link reset password telah dikirim ke email Anda. Silakan cek email dan ikuti instruksi untuk reset password.');
      } else {
        // Provide more specific error messages
        if (data.error) {
          if (data.error.includes('not found') || data.error.includes('not registered')) {
            setError('Email tidak terdaftar dalam sistem. Pastikan email sudah benar.');
          } else if (data.error.includes('rate limit') || data.error.includes('too many')) {
            setError('Terlalu banyak permintaan. Silakan tunggu beberapa saat sebelum mencoba lagi.');
          } else {
            setError(data.error);
          }
        } else {
          setError('Terjadi kesalahan saat mengirim email reset password. Silakan coba lagi.');
        }
      }
    } catch (error) {
      console.error('Reset password error:', error);
      if (error.message.includes('Network Error') || error.message.includes('Failed to fetch')) {
        setError('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
      } else {
        setError('Gagal mengirim email reset password. Silakan coba lagi.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleShowResetForm = () => {
    setShowResetForm(true);
    setError('');
    setResetMessage('');
    setResetSuccess(false);
  };

  const handleBackToLogin = () => {
    setShowResetForm(false);
    setError('');
    setResetMessage('');
    setResetSuccess(false);
    setResetEmail('');
  };  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return React.createElement('div', { className: "min-h-screen flex flex-col md:flex-row" },
    // Sisi Kiri - Visual Background
    React.createElement('div', {
      className: "md:w-1/2 relative bg-cover bg-center bg-no-repeat flex items-center justify-center",      style: {
        backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.5)), url('/background.jpeg')`
      }
    },
      React.createElement('div', { className: "text-center text-white px-8" },
        // Logo
        React.createElement('div', { className: "mb-0" },          React.createElement('img', { 
            src: "/logo.png", 
            alt: "Alas Klasik Logo",
            className: "w-24 h-24 md:w-[267px] md:h-[325px] mx-auto mb-0 object-contain"
          })
        ),        React.createElement('h2', { 
          className: "text-[36px] font-bold mb-6 -mt-4 md:-mt-20",
          style: { fontFamily: 'Roboto, sans-serif' }
        }, 'WELCOME'),        React.createElement('p', { 
          className: "text-lg md:text-[18px] mb-4 max-w-md mx-auto",
          style: { fontFamily: 'Roboto, sans-serif' }
        }, 'Jaga sepatu Anda tetap bersih dan terawat.'),        React.createElement('p', { 
          className: "text-sm md:text-[18px] opacity-80 mx-auto",
          style: { fontFamily: 'Roboto, sans-serif' }
        }, 'Daftar sekarang untuk menikmati layanan laundry sepatu kami yang terpercaya.')
      )
    ),

    // Sisi Kanan - Form Login
    React.createElement('div', { className: "md:w-1/2 bg-[#294647] flex items-center justify-center p-8" },
      React.createElement('div', { className: "w-full max-w-md" },
        // Card Login
        React.createElement('div', { className: "bg-white rounded-lg shadow-xl p-8" },
          // Header
          React.createElement('div', { className: "mb-8" },
            React.createElement('p', { className: "text-sm text-gray-600 mb-2" }, 'Admin'),
            React.createElement('h3', { className: "text-3xl font-bold text-gray-800 mb-2" }, 
              showResetForm ? 'Reset Password' : 'Masuk'
            ),
            React.createElement('p', { className: "text-gray-500 text-sm" },
              showResetForm 
                ? 'Masukkan email Anda untuk menerima link reset password.'
                : 'Masuk untuk mengelola pesanan dan status cucian sepatu.'
            )
          ),

          // Form
          showResetForm ? 
            // Reset Password Form
            React.createElement('form', { onSubmit: handleRequestPasswordReset, className: "space-y-6" },
              // Back Button
              React.createElement('div', { className: "flex items-center mb-4" },
                React.createElement('button', {
                  type: "button",
                  onClick: handleBackToLogin,
                  className: "text-[#22939e] text-sm hover:underline transition-all cursor-pointer bg-transparent border-none flex items-center"
                }, '← Kembali ke Login')
              ),

              // Reset Email Field
              React.createElement('div', null,
                React.createElement('label', { 
                  htmlFor: "resetEmail", 
                  className: "block text-sm font-medium text-gray-700 mb-2" 
                }, 'Alamat Email'),
                React.createElement('input', {
                  id: "resetEmail",
                  type: "email",
                  value: resetEmail,
                  onChange: (e) => setResetEmail(e.target.value),
                  placeholder: "Masukkan alamat email Anda",
                  className: "w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-[#5a57d4] focus:border-transparent outline-none transition-all placeholder:text-gray-400",
                  required: true,
                  disabled: resetSuccess
                })
              ),

              // Success/Error Message
              (resetMessage || error) && React.createElement('div', { 
                className: `text-sm text-center p-3 rounded-md ${
                  resetSuccess 
                    ? 'text-green-700 bg-green-50 border border-green-200' 
                    : 'text-[#ff3b30] bg-red-50'
                }`
              }, resetMessage || error),

              // Submit Button
              !resetSuccess && React.createElement('button', {
                type: "submit",
                disabled: isLoading,
                className: "w-full bg-[#5a57d4] text-white rounded-md py-3 font-bold hover:bg-[#4c49c7] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              }, isLoading ? 'Mengirim...' : 'Kirim Link Reset Password')
            )
          :
            // Login Form
            React.createElement('form', { onSubmit: handleLogin, className: "space-y-6" },
            // Email Field
            React.createElement('div', null,
              React.createElement('label', { 
                htmlFor: "email", 
                className: "block text-sm font-medium text-gray-700 mb-2" 
              }, 'Alamat Email'),
              React.createElement('input', {
                id: "email",
                type: "email",
                value: email,
                onChange: (e) => setEmail(e.target.value),
                placeholder: "Alamat email",
                className: "w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-[#5a57d4] focus:border-transparent outline-none transition-all placeholder:text-gray-400",
                required: true
              })
            ),

            // Password Field
            React.createElement('div', null,
              React.createElement('label', { 
                htmlFor: "password", 
                className: "block text-sm font-medium text-gray-700 mb-2" 
              }, 'Kata Sandi'),
              React.createElement('div', { className: "relative" },
                React.createElement('input', {
                  id: "password",
                  type: showPassword ? 'text' : 'password',
                  value: password,
                  onChange: (e) => setPassword(e.target.value),
                  placeholder: "Kata sandi",
                  className: "w-full border border-gray-300 rounded-md p-3 pr-12 focus:ring-2 focus:ring-[#5a57d4] focus:border-transparent outline-none transition-all placeholder:text-gray-400",
                  required: true
                }),
                React.createElement('button', {
                  type: "button",
                  onClick: togglePasswordVisibility,
                  className: "absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 transition-colors cursor-pointer"
                },
                  showPassword ? React.createElement(EyeOff, { size: 20 }) : React.createElement(Eye, { size: 20 })
                )
              ),
              
              // Forgot Password Link
              React.createElement('div', { className: "text-right mt-2" },
                React.createElement('button', { 
                  type: "button",
                  onClick: handleShowResetForm,
                  className: "text-[#22939e] text-sm hover:underline transition-all cursor-pointer bg-transparent border-none"
                }, 'Lupa kata sandi?')
              )
            ),

            // Error Message
            error && React.createElement('div', { 
              className: "text-[#ff3b30] text-sm text-center bg-red-50 p-3 rounded-md" 
            }, error),

            // Submit Button
            React.createElement('button', {
              type: "submit",
              disabled: isLoading,
              className: "w-full bg-[#5a57d4] text-white rounded-md py-3 font-bold hover:bg-[#4c49c7] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            }, isLoading ? 'Memproses...' : 'Masuk')
          )
        )
      )
    )
  );
};

export default Login;
