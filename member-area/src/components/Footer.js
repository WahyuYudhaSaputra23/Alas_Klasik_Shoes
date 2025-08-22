import React from 'react';

const Footer = () => {
  return (
    <footer style={{ backgroundColor: '#202937' }} className="text-white py-8">
      <div className="container mx-auto text-center px-4">
        <p className="text-gray-300 mb-2">Alasklasikshoesclean.com - JL. Ki Ageng Pemanahan, Yogyakarta</p>
        <p className="text-gray-300 mb-2">WhatsApp: 0882-3250-5663 | Instagram: @alasklasik</p>
        <p className="text-gray-500 text-sm">&copy; {new Date().getFullYear()} alasklasikshoesclean.com All rights reserved.</p>
      </div>
    </footer>
  );
};

export default Footer;