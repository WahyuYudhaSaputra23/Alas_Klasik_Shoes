import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  ShoppingCart, 
  Wrench, 
  Users, 
  FileText
} from 'lucide-react';
import clsx from 'clsx';

const Sidebar = () => {
  const location = useLocation();

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
    { id: 'pesanan', label: 'Pesanan', icon: ShoppingCart, path: '/pesanan' },
    { id: 'layanan', label: 'Layanan', icon: Wrench, path: '/layanan' },
    { id: 'pengguna', label: 'Pengguna', icon: Users, path: '/pengguna' },
    { id: 'laporan', label: 'Laporan', icon: FileText, path: '/laporan' },
  ];
  return React.createElement('aside', {
    className: "w-64 bg-sidebar h-screen fixed left-0 top-0 z-30 overflow-y-auto"
  }, [
    React.createElement('div', {
      key: 'content',
      className: "p-4"
    }, [      // Logo Section
      React.createElement('div', {
        key: 'logo',
        className: "mb-4 text-center"
      }, [        React.createElement('img', {
          key: 'logo-img',
          src: "/logo_alas_klasik.png",
          alt: 'Alas Klasik Logo',
          className: "w-28 h-28 mx-auto mb-2 object-contain"
        }),
      ]),

      // Navigation Menu
      React.createElement('nav', {
        key: 'nav',
        className: "space-y-2"
      }, menuItems.map((item) => {
        const IconComponent = item.icon;
        const isActive = location.pathname === item.path || 
                        (item.path === '/pesanan' && location.pathname.startsWith('/pesanan'));
        
        return React.createElement(Link, {
          key: item.id,
          to: item.path,
          className: clsx(
            'w-full flex items-center space-x-3 px-3 py-2.5 text-left transition-all duration-200 rounded-lg',
            isActive 
              ? 'bg-white text-gray-900 font-semibold shadow-sm' 
              : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
          )
        }, [
          React.createElement(IconComponent, {
            key: 'icon',
            size: 20,
            className: "flex-shrink-0"
          }),
          React.createElement('span', {
            key: 'label',
            className: "truncate"
          }, item.label)
        ]);
      }))
    ])
  ]);
};
export default Sidebar;
