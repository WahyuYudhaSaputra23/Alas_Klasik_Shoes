import React from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import { useAuth } from '../utils/authContext.js';

const Layout = ({ children }) => {
  const { logout, user } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
      // Navigation will be handled by the auth context
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };  return React.createElement('div', {
    className: "flex h-screen bg-content overflow-hidden"
  }, [
    // Sidebar - Fixed position
    React.createElement(Sidebar, {
      key: 'sidebar'
    }),
    // Main Content Area - Offset by sidebar width
    React.createElement('div', {
      key: 'main-content',
      className: "flex-1 flex flex-col min-w-0 ml-64"
    }, [
      // Header - Fixed at top
      React.createElement(Header, {
        key: 'header',
        onLogout: handleLogout,
        user: user
      }),
      // Main content area - Scrollable
      React.createElement('main', {
        key: 'main',
        className: "flex-1 p-6 bg-content overflow-y-auto overflow-x-hidden"
      }, children)
    ])
  ]);
};

export default Layout;
