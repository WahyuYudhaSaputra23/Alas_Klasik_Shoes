import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../utils/apiClient.js';

const Layanan = () => {
  const navigate = useNavigate();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch services from API
  useEffect(() => {
    fetchServices();
  }, []);
  const fetchServices = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Get all services without pagination limits
      const params = {
        page: 1,
        limit: 1000 // Set a high limit to ensure we get all services
      };
      
      const response = await apiClient.getServices(params);
      
      if (response.status === 'success' && response.data) {
        // Show all services from API response (both active and inactive)
        const allServices = response.data.services || response.data || [];
        setServices(allServices);
      }
    } catch (error) {
      console.error('Error fetching services:', error);
      setError('Gagal memuat data layanan. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };  

  // Display all services from API
  const displayServices = services;

  return (
    <div className="min-h-screen bg-[#fdfdfd]">
      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center py-24">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-[#22939e] mx-auto mb-4"></div>
            <p className="text-gray-600 text-lg">Memuat layanan...</p>
          </div>
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="max-w-4xl mx-auto px-4 py-12">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
            <div className="text-red-600 mb-4">
              <svg className="h-12 w-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-red-800 mb-2">Gagal Memuat Layanan</h3>
            <p className="text-red-700 mb-4">{error}</p>
            <button
              onClick={fetchServices}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Coba Lagi
            </button>
          </div>
        </div>
      )}      {/* Services Content */}
      {!loading && (
        <>
          {/* Services Grid Section */}
          <section className="py-24 bg-white relative">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 to-indigo-50/50"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
                        <h2 className="text-4xl lg:text-4xl font-bold text-gray-900 mb-6">
              Pilih Layanan Yang Sesuai
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-4">
              Kami menyediakan berbagai jenis layanan perawatan sepatu dengan kualitas terjamin
            </p>

          </div>          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {displayServices.length > 0 ? (
              displayServices.map((service) => (
                <div key={service.id} className="group bg-white rounded-3xl shadow-xl hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-3 border border-gray-100 overflow-hidden">
                  {/* Service Image */}
                  <div className="relative h-48 overflow-hidden">
                    <img
                      src={service.image_url ? apiClient.getImageUrl(service.image_url) : service.image || "https://via.placeholder.com/300x200?text=No+Image"}
                      alt={service.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      onError={(e) => {
                        e.target.src = "https://via.placeholder.com/300x200?text=No+Image";
                      }}
                    />
                    <div className="absolute top-4 right-4 bg-[#22939e] text-white px-3 py-1 rounded-full text-sm font-semibold">
                      {service.duration ? `${service.duration} Hari` : '2-3 Hari'}
                    </div>
                    
                    {/* Status indicator for inactive services */}
                    {!service.is_active && (
                      <div className="absolute top-4 left-4 bg-red-500 text-white px-3 py-1 rounded-full text-sm font-semibold">
                        Tidak Aktif
                      </div>
                    )}
                  </div>

                  {/* Service Content */}
                  <div className="p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-bold text-gray-900">
                        {service.name}
                      </h3>
                      <div className="text-2xl font-bold text-[#22939e]">
                        {service.price ? apiClient.formatCurrency(service.price) : service.price}
                      </div>
                    </div>
                    
                    <p className="text-gray-600 leading-relaxed">
                      {service.description}
                    </p>
                    <button 
                      onClick={() => service.is_active && navigate('/order', { 
                        state: { 
                          selectedService: {
                            id: service.id,
                            name: service.name,
                            price: service.price,
                            description: service.description,
                            duration: service.duration
                          }
                        }
                      })}
                      disabled={!service.is_active}
                      className={`w-full font-semibold py-3 px-6 rounded-xl transition-colors duration-200 transform hover:scale-105 ${
                        service.is_active 
                          ? 'bg-[#22939e] hover:bg-[#1a7480] text-white cursor-pointer' 
                          : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      }`}
                    >
                      {service.is_active ? 'Pesan Sekarang' : 'Layanan Tidak Tersedia'}
                    </button>
                  </div>
                </div>
              ))
            ) : (
              !loading && (
                <div className="col-span-full text-center py-12">
                  <div className="text-gray-400 mb-4">
                    <svg className="h-16 w-16 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-600 mb-2">Belum Ada Layanan</h3>
                  <p className="text-gray-500">Saat ini belum ada layanan yang tersedia.</p>
                </div>
              )
            )}
          </div></div>
      </section>

      
        </>
      )}
    </div>
  );
};

export default Layanan;
