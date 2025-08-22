import React from 'react';
import { MapPin, Clock } from 'lucide-react';
import UsersIcon from '../assets/icon/users.svg';
import TagIcon from '../assets/icon/tag.svg';
import TruckIcon from '../assets/icon/truck.svg';

const About = () => {
  const features = [
    {
      icon: UsersIcon,
      title: "Tim Profesional",
      description: "Tenaga profesional kami yang berpengalaman siap memberikan perawatan terbaik untuk sepatu Anda."
    },
    {
      icon: TagIcon,
      title: "Harga Terjangkau", 
      description: "Kami menawarkan harga yang kompetitif tanpa mengurangi kualitas layanan."
    },
    {
      icon: TruckIcon,
      title: "Layanan Antar Jemput",
      description: "Nikmati kemudahan layanan antar jemput kami yang cepat dan terpercaya."
    }
  ];
  return (
    <div className="min-h-screen bg-[#fdfdfd]">
      
      {/* Hero Section */}
      <section className="relative bg-[#22939e] overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-[#22939e]/90 to-[#1a7480]/90"></div>
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-10 w-32 h-32 bg-white rounded-full blur-3xl"></div>
          <div className="absolute bottom-20 right-10 w-40 h-40 bg-white rounded-full blur-3xl"></div>
        </div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <h1 className="text-5xl lg:text-6xl font-bold text-white leading-tight mb-6">
              Tentang Kami
            </h1>
            <p className="text-xl text-blue-100 leading-relaxed max-w-3xl mx-auto">
              Solusi Terbaik untuk Perawatan Sepatu Anda
            </p>
          </div>
        </div>
      </section>      {/* About Content Section */}
      <section className="py-24 bg-white relative">
        <div className="absolute inset-0  from-blue-50/50 to-indigo-50/50"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">          <div className="space-y-12">
            {/* Title and Description */}
            <div className="text-left space-y-8">
              <h2 className="text-4xl lg:text-4xl font-bold text-gray-900 leading-tight">
                Siapa Kami?
              </h2>
              <p className="text-lg text-gray-600 leading-relaxed max-w">
                Didirikan pada tahun 2024, Alas Klasik Shoes Clean adalah layanan cuci sepatu profesional yang mengutamakan kualitas. Kami merawat berbagai jenis sepatu, mulai dari sneakers hingga sepatu formal, menggunakan bahan pembersih berkualitas dan teknik tepat untuk hasil yang bersih, wangi, dan awet.
              </p>
            </div>

            {/* Images Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-16">
              <img
                src="https://assets.api.uizard.io/api/cdn/stream/13904e96-7c2c-494e-87ed-4aafd28dee0e.png"
                alt="Layanan Cuci Sepatu Professional"
                className="w-full h-80 object-cover rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
              />
              <img
                src="https://assets.api.uizard.io/api/cdn/stream/9862f1a1-73ca-4260-a422-884fa726adf8.png"
                alt="Tim Professional Alas Klasik"
                className="w-full h-80 object-cover rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
              />
            </div>

            
          </div>
        </div>
      </section>

      {/* Why Choose Us Section */}
      <section className="py-24 bg-white from-gray-50 to-blue-50 relative">
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-10 left-10 w-64 h-64 bg-[#22939e] rounded-full blur-3xl"></div>
          <div className="absolute bottom-10 right-10 w-64 h-64 bg-yellow-400 rounded-full blur-3xl"></div>
        </div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-left mb-20">
            <h2 className="text-4xl lg:text-4xl font-bold text-gray-900 mb-6">
              Mengapa Memilih Kami?
            </h2>
          </div>          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {features.map((feature, index) => (              <div key={index} className="group bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 border border-gray-100">
                <div className="flex items-center justify-center mb-8 mx-auto">
                  <img src={feature.icon} alt="" className="w-12 h-12" />
                </div>                <h3 className="text-2xl font-bold text-gray-900 mb-4 text-center">
                  {feature.title}
                </h3>
                <p className="text-gray-600 leading-relaxed text-center">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Location Section */}
      <section className="py-24 bg-white relative">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-left mb-20">
            <h2 className="text-4xl lg:text-4xl font-bold text-gray-900 mb-6">
              Temukan Lokasi Kami Dibawah Ini!
            </h2>
          </div>          {/* Map Container */}
          <div className="relative rounded-3xl overflow-hidden shadow-2xl">
            {/* Google Maps Embed */}            <div className="h-96 bg-gradient-to-br from-green-50 to-green-100">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d495.41!2d110.3815934!3d-7.8349882!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e7a57005104f0ed%3A0x468eb9a750aca32!2sAlas%20Klasik%20Shoes%20Clean%20(%20Cuci%20Sepatu%20)!5e0!3m2!1sen!2sid!4v1733650000000!5m2!1sen!2sid"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen=""
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Lokasi Alas Klasik Shoes Clean"
              ></iframe>
            </div>
            
            {/* Info Overlay */}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-6">
              <div className="text-white space-y-2">
                <div className="flex items-center space-x-2">
                  <MapPin size={20} className="text-white" />
                  <h3 className="text-lg font-bold">Alas Klasik Shoes Clean</h3>
                </div>
                <p className="text-sm opacity-90">Jl. Ki Ageng Pemanahan, Pakualaman, Yogyakarta</p>
                <div className="flex items-center space-x-2">
                  <Clock size={16} className="text-white" />
                  <p className="text-sm opacity-90">Senin - Minggu, 08:00 - 20:00</p>
                </div>                <a 
                  href="https://www.google.com/maps/dir//-7.8349882,110.3815934"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center space-x-2 bg-[#22939e] text-white px-4 py-2 rounded-lg hover:bg-[#1a7480] transition-colors text-sm mt-2"
                >
                  <MapPin size={16} />
                  <span>Dapatkan Petunjuk Arah</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

        </div>
  );
};

export default About;
