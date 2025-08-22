import React, { useState, useEffect, useRef } from 'react';
import { User, LogOut, ChevronDown } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';

// Shoe Icon Component
const ShoeIcon = ({ size = 24, className = "" }) => (
  <svg 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="currentColor" 
    className={className}
  >
    <path d="M2,18H22V20H2V18M7.5,4C9,4 10.24,4.69 10.84,5.76L11.5,7H21A1,1 0 0,1 1,1L22,8V16H2V12L7.5,4M7.5,6L4,12H20V10H11L9.84,7.76C9.64,7.34 9.11,7 8.5,7H7.5V6Z"/>
  </svg>
);

const Header = ({ isLoggedIn = false, user = null, onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);  const dropdownRef = useRef(null);
  const mobileMenuRef = useRef(null);
  const mobileMenuButtonRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsUserMenuOpen(false);
      }
      if (mobileMenuRef.current && 
          !mobileMenuRef.current.contains(event.target) &&
          mobileMenuButtonRef.current &&
          !mobileMenuButtonRef.current.contains(event.target)) {
        setIsMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <header className="bg-[#22939e] shadow-md">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">          {/* Logo */}          <div className="flex-shrink-0">
            <button 
              onClick={() => navigate('/')}
              className="flex items-center space-x-2 text-white hover:text-yellow-400 transition-colors duration-200 cursor-pointer font-roboto"
            >
              <img src="/Iconshoe.png" alt="Shoe Icon" className="w-7 h-7" />
              <span className="text-xl font-bold" style={{ fontFamily: 'Roboto, sans-serif' }}>Alas Klasik Shoes Clean</span>
            </button>
          </div>

          {/* Navigation Menu - Desktop */}
          <div className="hidden md:block flex-grow text-center">            <div className="ml-10 inline-flex items-baseline space-x-8">
              <button
                onClick={() => navigate('/')}
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200 cursor-pointer text-white hover:text-gray-200 ${
                  location.pathname === '/' || location.pathname === '/home'
                    ? 'border-b-2 border-white' 
                    : ''
                }`}
              >
                Beranda
              </button>
              <button
                onClick={() => navigate('/about')}
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200 cursor-pointer text-white hover:text-gray-200 ${
                  location.pathname === '/about'
                    ? 'border-b-2 border-white' 
                    : ''
                }`}
              >
                Tentang
              </button>
              <button
                onClick={() => navigate('/layanan')}
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200 cursor-pointer text-white hover:text-gray-200 ${
                  location.pathname === '/layanan'
                    ? 'border-b-2 border-white' 
                    : ''
                }`}
              >
                Layanan
              </button>
              <button
                onClick={() => navigate('/pesanan')}
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200 cursor-pointer text-white hover:text-gray-200 ${
                  location.pathname === '/pesanan'
                    ? 'border-b-2 border-white' 
                    : ''
                }`}
              >
                Pesanan Saya
              </button>
            </div>
          </div>

          {/* Auth Buttons atau User Menu */}
          <div className="hidden md:block">            {isLoggedIn ? (
              <div className="ml-4 flex items-center">
                <div className="relative" ref={dropdownRef}>
                  <button
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className="flex items-center space-x-2 text-white hover:text-gray-200 px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200 cursor-pointer"
                  >
                    <User size={20} />
                    <span>{user?.name || 'User'}</span>
                    <ChevronDown size={16} />
                  </button>
                    {/* Dropdown Menu */}
                  {isUserMenuOpen && (
                    <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-10">
                      {/* User Profile Section */}
                      <div className="px-4 py-3 border-b border-gray-100">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                            <User size={20} className="text-gray-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {user?.name || 'Nama Pelanggan'}
                            </p>
                            <p className="text-sm text-gray-500 truncate">
                              {user?.email || 'admin@example.com'}
                            </p>
                          </div>
                        </div>
                      </div>
                        {/* Menu Options */}                      <div className="py-1">
                        <button
                          onClick={() => {
                            navigate('/profile');
                            setIsUserMenuOpen(false);
                          }}
                          className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
                        >
                          Pengaturan Akun
                        </button>
                      </div>
                        {/* Logout Button */}
                      <div className="px-4 py-2">
                        <button
                          onClick={() => {
                            onLogout();
                            setIsUserMenuOpen(false);
                            navigate('/');
                          }}
                          className="w-full bg-red-500 hover:bg-red-600 text-white font-medium py-2 px-4 rounded-md text-sm transition-colors duration-200 cursor-pointer"
                        >
                          Keluar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>            ) : (
              <div className="ml-4 flex items-center space-x-4">                <button 
                  onClick={() => navigate('/login')}
                  className="text-white hover:text-white px-3 py-2 text-sm font-medium transition-colors duration-200 cursor-pointer"
                >
                  Masuk
                </button>
                <button 
                  onClick={() => navigate('/login', { state: { activeTab: 'daftar' } })}
                  className="bg-white text-[#22939e] hover:bg-white px-4 py-2 rounded-md text-sm font-medium transition-colors duration-200 cursor-pointer"
                >
                  Daftar
                </button>
              </div>
            )}
          </div>          {/* Mobile menu button */}
          <div className="md:hidden">
            <button
              ref={mobileMenuButtonRef}
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="text-white hover:text-gray-200 inline-flex items-center justify-center p-2 rounded-md focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[#22939e] cursor-pointer"
              aria-controls="mobile-menu"
              aria-expanded="false"
            >
              <span className="sr-only">Open main menu</span>
              <svg
                className="block h-6 w-6"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </button>
          </div>
        </div>        {/* Mobile menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden" id="mobile-menu" ref={mobileMenuRef}>
            <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">              <button
                onClick={() => {
                  navigate('/');
                  setIsMobileMenuOpen(false);
                }}
                className={`block px-3 py-2 rounded-md text-base font-medium w-full text-left cursor-pointer text-white hover:text-gray-200 ${
                  location.pathname === '/' || location.pathname === '/home'
                    ? 'bg-[#1a7480]' 
                    : ''
                }`}
              >
                Beranda
              </button>
              <button
                onClick={() => {
                  navigate('/about');
                  setIsMobileMenuOpen(false);
                }}
                className={`block px-3 py-2 rounded-md text-base font-medium w-full text-left cursor-pointer text-white hover:text-gray-200 ${
                  location.pathname === '/about'
                    ? 'bg-[#1a7480]' 
                    : ''
                }`}
              >
                Tentang
              </button>
              <button
                onClick={() => {
                  navigate('/layanan');
                  setIsMobileMenuOpen(false);
                }}
                className={`block px-3 py-2 rounded-md text-base font-medium w-full text-left cursor-pointer text-white hover:text-gray-200 ${
                  location.pathname === '/layanan'
                    ? 'bg-[#1a7480]' 
                    : ''
                }`}
              >
                Layanan
              </button>
              <button
                onClick={() => {
                  navigate('/pesanan');
                  setIsMobileMenuOpen(false);
                }}
                className={`block px-3 py-2 rounded-md text-base font-medium w-full text-left cursor-pointer text-white hover:text-gray-200 ${
                  location.pathname === '/pesanan'
                    ? 'bg-[#1a7480]' 
                    : ''
                }`}
              >
                Pesanan Saya
              </button>
                <div className="border-t border-gray-300 pt-4 pb-3">
                {isLoggedIn ? (
                  <div className="px-3 py-3 space-y-3">
                    {/* User Profile Section */}
                    <div className="flex items-center space-x-3 pb-3 border-b border-gray-400">
                      <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                        <User size={20} className="text-gray-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">
                          {user?.name || 'Nama Pelanggan'}
                        </p>
                        <p className="text-xs text-gray-300 truncate">
                          {user?.email || 'admin@example.com'}
                        </p>
                      </div>
                    </div>                    {/* Account Settings */}
                    <button 
                      onClick={() => {
                        navigate('/profile');
                        setIsMobileMenuOpen(false);
                      }}
                      className="text-white hover:text-gray-200 block w-full text-left py-2 text-base font-medium cursor-pointer"
                    >
                      Pengaturan Akun
                    </button>
                      {/* Logout Button */}
                    <button 
                      onClick={() => {
                        onLogout();
                        setIsMobileMenuOpen(false);
                        navigate('/');
                      }}
                      className="w-full bg-red-500 hover:bg-red-600 text-white font-medium py-2 px-4 rounded-md text-sm transition-colors duration-200 cursor-pointer"
                    >
                      Keluar
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col space-y-3">                    <button 
                      onClick={() => {
                        navigate('/login');
                        setIsMobileMenuOpen(false);
                      }}
                      className="text-white hover:text-white block px-3 py-2 text-base font-medium text-left cursor-pointer"
                    >
                      Masuk
                    </button>
                    <button 
                      onClick={() => {
                        navigate('/login', { state: { activeTab: 'daftar' } });
                        setIsMobileMenuOpen(false);
                      }}
                      className="bg-white text-[#22939e] hover:bg-white block px-3 py-2 rounded-md text-base font-medium cursor-pointer"
                    >
                      Daftar
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
};

export default Header;