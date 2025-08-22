import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import Header from './components/Header.js';
import Footer from './components/Footer.js';
import ProtectedRoute from './components/ProtectedRoute.js';
import Home from './pages/Home.js';
import About from './pages/About.js';
import Layanan from './pages/Layanan.js';
import Pesanan from './pages/Pesanan.js';
import OrderForm from './pages/OrderForm.js';
import Login from './pages/Login.js';
import Profile from './pages/Profile.js';
import ResetPassword from './pages/ResetPassword.js';
import apiClient from './utils/apiClient.js';

const AppContent = () => {  const location = useLocation();
  const navigate = useNavigate();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);  // Check localStorage on app load and verify token
  useEffect(() => {
    const initializeAuth = async () => {
      const storedLoginStatus = localStorage.getItem('isLoggedIn');
      const storedUserData = localStorage.getItem('userData');
      const authToken = localStorage.getItem('authToken');
      
      if (storedLoginStatus === 'true' && storedUserData && authToken) {
        try {
          // Verify token with backend
          const verificationResult = await apiClient.verifyToken();
          
          if (verificationResult.status === 'success') {
            // Token is valid, set user state
            setIsLoggedIn(true);
            setUser(JSON.parse(storedUserData));
          } else {
            // Token is invalid, clear authentication
            console.log('Token verification failed:', verificationResult.message);
            apiClient.logout();
            setIsLoggedIn(false);
            setUser(null);
          }
        } catch (error) {
          // Token verification failed, clear authentication
          console.error('Token verification error:', error);
          
          // Check if it's a rate limiting error
          if (error.message.includes('Too many requests')) {
            console.log('Rate limited during token verification. User will remain logged in locally.');
            // In case of rate limiting, trust the localStorage for now
            setIsLoggedIn(true);
            setUser(JSON.parse(storedUserData));
          } else {
            // For other errors, logout the user
            apiClient.logout();
            setIsLoggedIn(false);
            setUser(null);
          }
        }
      } else {        // No stored auth data, ensure user is logged out
        setIsLoggedIn(false);
        setUser(null);
      }
      
      setIsInitializing(false);
    };

    initializeAuth();
  }, []);

  const handleLogin = (success, userData = null) => {
    setIsLoggedIn(success);
    if (success && userData) {
      setUser(userData);
      // Redirect to pesanan page after successful login
      navigate('/pesanan');
    } else if (!success) {
      setUser(null);
      // Clear localStorage on failed login
      localStorage.removeItem('isLoggedIn');
      localStorage.removeItem('userData');
    }
  };

  const handleLogout = () => {
    // Use apiClient logout method to clear the JWT token
    apiClient.logout();
    
    setIsLoggedIn(false);
    setUser(null);
    navigate('/');
  };

  const handleUpdateProfile = (updatedData) => {
    setUser(prev => ({
      ...prev,
      ...updatedData,
      name: updatedData.namaLengkap,
      email: updatedData.alamatEmail,
      phone: updatedData.nomorTelepon,
      address: updatedData.alamat
    }));  };

  // Show loading screen while initializing authentication
  if (isInitializing) {
    return (
      <div className="min-h-screen bg-[#fdfdfd] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-[#22939e] mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Memuat aplikasi...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fdfdfd]">
      {location.pathname !== '/login' && (
        <Header isLoggedIn={isLoggedIn} user={user} onLogout={handleLogout} />
      )}
      
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/home" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/layanan" element={<Layanan />} />        <Route path="/pesanan" element={<Pesanan isLoggedIn={isLoggedIn} user={user} onLogout={handleLogout} />} />
        <Route path="/order" element={
          <ProtectedRoute isLoggedIn={isLoggedIn}>
            <OrderForm isLoggedIn={isLoggedIn} user={user} />
          </ProtectedRoute>
        } />
        <Route path="/login" element={<Login onLogin={handleLogin} />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/profile" element={
          <ProtectedRoute isLoggedIn={isLoggedIn}>
            <Profile user={user} onUpdateProfile={handleUpdateProfile} />
          </ProtectedRoute>
        } />
      </Routes>
      
      {location.pathname !== '/login' && <Footer />}
    </div>
  );
};

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;
