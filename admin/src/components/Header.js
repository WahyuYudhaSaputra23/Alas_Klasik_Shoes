import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, User, LogOut, Settings, ChevronDown } from 'lucide-react';
import apiClient from '../utils/apiClient.js';

const Header = ({ onLogout, user }) => {
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const dropdownRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  
  const profileData = {
    namaLengkap: user?.name || 'Alex Tan',
    email: user?.email || 'admin@example.com'
  };

  // Get current profile photo URL
  const getProfilePhotoUrl = () => {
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
      if (profilePhoto.startsWith('http')) {
        return profilePhoto;
      }
      // Otherwise, construct the full URL
      return `${apiClient.baseURL}/uploads/profile-photos/${profilePhoto}`;
    }
    
    // Use a data URL as fallback to avoid network issues
    return 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHZpZXdCb3g9IjAgMCAzMiAzMiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjMyIiBoZWlnaHQ9IjMyIiBmaWxsPSIjZTVlN2ViIi8+CjxjaXJjbGUgY3g9IjE2IiBjeT0iMTMiIHI9IjUiIGZpbGw9IiM2YjcyODAiLz4KPHBhdGggZD0iTTggMjRjMC01LjUyMyA0LjQ3Ny0xMCAxMC0xMHMxMCA0LjQ3NyAxMCAxMHY0SDBWMjR6IiBmaWxsPSIjNmI3MjgwIi8+Cjx0ZXh0IHg9IjE2IiB5PSIzMCIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjMiIGZpbGw9IiM2YjcyODAiIHRleHQtYW5jaG9yPSJtaWRkbGUiPlVTRVI8L3RleHQ+Cjwvc3ZnPgo=';
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowProfileDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleLogout = () => {
    setShowProfileDropdown(false);
    if (onLogout) {
      onLogout();
    }
  };

  const getPageTitle = (pathname) => {
    if (pathname.includes('/pesanan/') && pathname.includes('/print')) {
      return 'Tagihan Pesanan';
    } else if (pathname.includes('/pesanan/') && pathname !== '/pesanan/tambah') {
      return 'Detail Pesanan';
    } else if (pathname === '/pesanan/tambah') {
      return 'Tambah Pesanan Baru';
    }
    
    switch (pathname) {
      case '/dashboard':
        return 'Dashboard';
      case '/pesanan':
        return 'Pesanan';
      case '/layanan':
        return 'Layanan';
      case '/pengguna':
        return 'Pengguna';
      case '/laporan':
        return 'Laporan';
      case '/pengaturan':
        return 'Pengaturan';
      default:
        return 'Dashboard';
    }
  };

  const handleProfileClick = () => {
    setShowProfileDropdown(!showProfileDropdown);
  };

  const handlePengaturanClick = () => {
    setShowProfileDropdown(false);
    navigate('/pengaturan');
  };  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4 sticky top-0 z-20 shadow-sm">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">{getPageTitle(location.pathname)}</h1>
        
        <div className="flex items-center space-x-4">
          
          {/* User Profile Dropdown */}
          <div className="relative" ref={dropdownRef}>            <button
              onClick={handleProfileClick}
              className="flex items-center space-x-2 text-gray-700 hover:text-gray-900 p-2 rounded-lg hover:bg-gray-100"
            >
              <img 
                src={getProfilePhotoUrl()}
                alt="Profile"
                className="w-8 h-8 rounded-full object-cover"
                onError={(e) => {
                  e.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHZpZXdCb3g9IjAgMCAzMiAzMiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjMyIiBoZWlnaHQ9IjMyIiBmaWxsPSIjZTVlN2ViIi8+CjxjaXJjbGUgY3g9IjE2IiBjeT0iMTMiIHI9IjUiIGZpbGw9IiM2YjcyODAiLz4KPHBhdGggZD0iTTggMjRjMC01LjUyMyA0LjQ3Ny0xMCAxMC0xMHMxMCA0LjQ3NyAxMCAxMHY0SDBWMjR6IiBmaWxsPSIjNmI3MjgwIi8+Cjx0ZXh0IHg9IjE2IiB5PSIzMCIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjMiIGZpbGw9IiM2YjcyODAiIHRleHQtYW5jaG9yPSJtaWRkbGUiPlVTRVI8L3RleHQ+Cjwvc3ZnPgo=';
                }}
              />
              <span className="text-sm font-medium">{profileData.namaLengkap}</span>
              <ChevronDown size={16} className={`transition-transform ${showProfileDropdown ? 'rotate-180' : ''}`} />
            </button>

            {/* Profile Dropdown Modal */}
            {showProfileDropdown && (
              <div className="absolute right-0 top-full mt-2 bg-white rounded-lg shadow-md p-4 w-64 z-50">                {/* Bagian Informasi Profil Singkat */}
                <div className="flex items-center space-x-3 mb-3 pb-3 border-b border-gray-200">
                  <img 
                    src={getProfilePhotoUrl()}
                    alt="Profile"
                    className="w-10 h-10 rounded-full object-cover"
                    onError={(e) => {
                      e.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiBmaWxsPSIjZTVlN2ViIi8+CjxjaXJjbGUgY3g9IjIwIiBjeT0iMTYiIHI9IjYiIGZpbGw9IiM2YjcyODAiLz4KPHBhdGggZD0iTTEwIDMwYzAtNi42MjcgNS4zNzMtMTIgMTItMTJzMTIgNS4zNzMgMTIgMTJ2NUgxMFYzMHoiIGZpbGw9IiM2YjcyODAiLz4KPHRleHQgeD0iMjAiIHk9IjM3IiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iNCIgZmlsbD0iIzZiNzI4MCIgdGV4dC1hbmNob3I9Im1pZGRsZSI+VVNFUjwvdGV4dD4KPC9zdmc+Cg==';
                    }}
                  />
                  <div>
                    <div className="font-semibold text-gray-900">{profileData.namaLengkap}</div>
                    <div className="text-sm text-gray-500">{profileData.email}</div>
                  </div>
                </div>

                {/* Bagian Navigasi/Aksi */}
                <div className="mb-3 pt-3 border-t border-gray-200">
                  <button
                    onClick={handlePengaturanClick}
                    className="w-full text-left py-2 text-gray-700 hover:bg-gray-100 cursor-pointer rounded px-2 transition-colors"
                  >
                    <div className="flex items-center space-x-2">
                      <Settings size={16} />
                      <span>Pengaturan Akun</span>
                    </div>
                  </button>
                </div>

                {/* Bagian Tombol Keluar */}
                <button
                  onClick={handleLogout}
                  className="bg-[#ff3b30] text-white rounded-md py-2 px-4 w-full font-bold hover:bg-[#e6342a] transition-colors"
                >
                  Keluar
                </button>
              </div>
            )}
          </div>
        </div>
      </div>    </header>
  );
};

export default Header;
