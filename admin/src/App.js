import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './utils/authContext.js';
import { Layout } from './components';
import { Dashboard, Login, Pesanan, Layanan, Pengguna, Laporan, Pengaturan, TambahPesanan, DetailPesanan, Print, ResetPassword } from './pages';
import './assets/styles/index.css';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return React.createElement('div', {
      className: 'flex items-center justify-center min-h-screen'
    }, [
      React.createElement('div', {
        key: 'spinner',
        className: 'animate-spin rounded-full h-8 w-8 border-b-2 border-primary'
      }),
      React.createElement('span', {
        key: 'text',
        className: 'ml-2'
      }, 'Loading...')
    ]);
  }
  
  return isAuthenticated ? children : React.createElement(Navigate, { to: '/login', replace: true });
};

// Public Route Component (redirects to dashboard if authenticated)
const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return React.createElement('div', {
      className: 'flex items-center justify-center min-h-screen'
    }, [
      React.createElement('div', {
        key: 'spinner',
        className: 'animate-spin rounded-full h-8 w-8 border-b-2 border-primary'
      }),
      React.createElement('span', {
        key: 'text',
        className: 'ml-2'
      }, 'Loading...')
    ]);
  }
  
  return isAuthenticated ? React.createElement(Navigate, { to: '/dashboard', replace: true }) : children;
};

const App = () => {
  return React.createElement(AuthProvider, null, [
    React.createElement(Router, { key: 'router' }, [
      React.createElement(Routes, { key: 'routes' }, [        // Public routes
        React.createElement(Route, {
          key: 'login',
          path: '/login',
          element: React.createElement(PublicRoute, null, React.createElement(Login))
        }),
        
        React.createElement(Route, {
          key: 'reset-password',
          path: '/reset-password',
          element: React.createElement(PublicRoute, null, React.createElement(ResetPassword))
        }),
        
        // Print route - Protected but without Layout (no header/sidebar)
        React.createElement(Route, {
          key: 'print',
          path: '/pesanan/:orderId/print',
          element: React.createElement(ProtectedRoute, null, React.createElement(Print))
        }),
        
        // Protected routes with Layout
        React.createElement(Route, {
          key: 'protected',
          path: '/*',
          element: React.createElement(ProtectedRoute, null, 
            React.createElement(Layout, null, [
              React.createElement(Routes, { key: 'nested-routes' }, [
                React.createElement(Route, {
                  key: 'dashboard',
                  path: '/dashboard',
                  element: React.createElement(Dashboard)
                }),
                React.createElement(Route, {
                  key: 'pesanan',
                  path: '/pesanan',
                  element: React.createElement(Pesanan)
                }),
                React.createElement(Route, {
                  key: 'layanan',
                  path: '/layanan',
                  element: React.createElement(Layanan)
                }),
                React.createElement(Route, {
                  key: 'pengguna',
                  path: '/pengguna',
                  element: React.createElement(Pengguna)
                }),
                React.createElement(Route, {
                  key: 'laporan',
                  path: '/laporan',
                  element: React.createElement(Laporan)
                }),
                React.createElement(Route, {
                  key: 'pengaturan',
                  path: '/pengaturan',
                  element: React.createElement(Pengaturan)
                }),
                React.createElement(Route, {
                  key: 'tambah-pesanan',
                  path: '/pesanan/tambah',
                  element: React.createElement(TambahPesanan)
                }),
                React.createElement(Route, {
                  key: 'detail-pesanan',
                  path: '/pesanan/:orderId',
                  element: React.createElement(DetailPesanan)
                }),
                React.createElement(Route, {
                  key: 'root-redirect',
                  path: '/',
                  element: React.createElement(Navigate, { to: '/dashboard', replace: true })
                }),
                React.createElement(Route, {
                  key: 'fallback',
                  path: '*',
                  element: React.createElement(Navigate, { to: '/dashboard', replace: true })
                })
              ])
            ])
          )
        })
      ])
    ])
  ]);
};

export default App;