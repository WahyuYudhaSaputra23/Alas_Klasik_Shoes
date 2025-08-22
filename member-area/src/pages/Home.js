import React, { useState } from 'react';
import { 
  ChevronLeft, 
  ChevronRight,
  Star
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import UsersIcon from '../assets/icon/users.svg';
import TagIcon from '../assets/icon/tag.svg';
import TruckIcon from '../assets/icon/truck.svg';

const Home = () => {
  const navigate = useNavigate();
  const [currentTestimonial, setCurrentTestimonial] = useState(0);
  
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
  
  const testimonials = [{
      id: 1,
      image: "https://assets.api.uizard.io/api/cdn/stream/47fb3c0b-96d1-44c7-b9c8-74992fcdb682.png",
      alt: "Customer testimonial"
    },
    {
      id: 2,
      image: "https://assets.api.uizard.io/api/cdn/stream/b5163a17-a2d4-47ef-a923-345707b53567.png",
      alt: "Customer testimonial"
    },
    {
      id: 3,
      image: "https://assets.api.uizard.io/api/cdn/stream/4378b141-c584-43a1-af3b-a25eef1b487b.png",
      alt: "Customer testimonial"
    },
    {
      id: 4,
      image: "https://assets.api.uizard.io/api/cdn/stream/07353de2-21c6-49a6-8c5b-f3de568a8691.png",
      alt: "Customer testimonial"
    },
    {
      id: 5,
      image: "https://assets.api.uizard.io/api/cdn/stream/47fb3c0b-96d1-44c7-b9c8-74992fcdb682.png",
      alt: "Customer testimonial"
    },
    {
      id: 6,
      image: "https://assets.api.uizard.io/api/cdn/stream/b5163a17-a2d4-47ef-a923-345707b53567.png",
      alt: "Customer testimonial"
    },
    {
      id: 7,
      image: "https://assets.api.uizard.io/api/cdn/stream/4378b141-c584-43a1-af3b-a25eef1b487b.png",
      alt: "Customer testimonial"
    },
    {
      id: 8,
      image: "https://assets.api.uizard.io/api/cdn/stream/07353de2-21c6-49a6-8c5b-f3de568a8691.png",
      alt: "Customer testimonial"
    }
  ];
  // Calculate total frames (each frame shows 4 images on desktop, 1 on mobile)
  const totalFrames = Math.ceil(testimonials.length / 4);
  const totalFramesMobile = testimonials.length;return (
    <div className="min-h-screen bg-[#fdfdfd]">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-r from-[#fdfdfd] to-[#fdfdfd] overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-[#fdfdfd]/90 to-[#fdfdfd]/90"></div>
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-10 w-32 h-32 bg-white rounded-full blur-3xl"></div>
          <div className="absolute bottom-20 right-10 w-40 h-40 bg-white rounded-full blur-3xl"></div>
        </div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            {/* Left Column - Text Content */}
            <div className="space-y-10 text-center lg:text-left">
              <div className="space-y-6">
                <h1 className="text-5xl lg:text-5xl font-bold text-black leading-tight">
                  Sepatu Bersih, Gaya 
                  <span className="block text-black"> Maksimal!</span>
                </h1>
                <p className="text-xl text-black leading-relaxed ">
                  Layanan laundry sepatu profesional, cepat, dan terpercaya. 
                </p>
              </div>
                <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">                <button 
                  onClick={() => navigate('/order')}
                  className="bg-[#2563eb] text-[#ffffff] px-10 py-4 rounded-2xl font-bold text-lg transition-all duration-300 shadow-2xl hover:shadow-yellow-400/25 transform hover:-translate-y-1 hover:scale-105 cursor-pointer"
                >
                  Pesan Sekarang
                </button>
              </div>
            </div>

            {/* Right Column - Image */}
            <div className="flex justify-center">
              <div className="relative group">
                <img
                  src="https://assets.api.uizard.io/api/cdn/stream/569c9b30-13f9-45e9-a87f-9f5ee58f5323.png"
                  alt="Sepatu Bersih"
                  className="relative  transition-all duration-300 transform group-hover:scale-105"
                />
                
              </div>
            </div>
          </div>
        </div>
      </section>      {/* Features Section */}
      <section className="py-24 bg-white relative">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 to-indigo-50/50"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <h2 className="text-4xl lg:text-4xl font-bold text-gray-900 mb-6">
              Mengapa Memilih Alas Klasik?
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
              Kami memberikan pelayanan terbaik dengan standar kualitas tinggi
              dan kepuasan pelanggan sebagai prioritas utama.
            </p>
          </div>          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {features.map((feature, index) => (
              <div key={index} className="group bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 border border-gray-100">
                <div className="flex items-center justify-center mb-8 mx-auto">
                  <img src={feature.icon} alt="" className="w-12 h-12" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4 text-center">
                  {feature.title}
                </h3>
                <p className="text-gray-600 leading-relaxed text-center">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>      {/* Testimonials/Gallery Section */}
      <section className="py-24 bg-gradient-to-br from-gray-50 to-blue-50 relative overflow-hidden">
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-10 left-10 w-64 h-64 bg-[#22939e] rounded-full blur-3xl"></div>
          <div className="absolute bottom-10 right-10 w-64 h-64 bg-yellow-400 rounded-full blur-3xl"></div>
        </div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <div className="inline-flex items-center px-4 py-2 bg-[#22939e]/10 text-[#22939e] rounded-full font-semibold text-sm mb-6">
              Testimonial Pelanggan
            </div>
            <h2 className="text-4xl lg:text-3xl font-bold text-gray-900 mb-8 max-w-4xl mx-auto">
              "Mereka Sudah Membuktikan, Kini Giliran Anda!"
            </h2>
          </div>          {/* Enhanced Carousel */}
          <div className="relative">
            {/* Desktop Carousel */}
            <div className="hidden md:block overflow-hidden rounded-3xl">
              <div 
                className="flex transition-transform duration-500 ease-in-out"
                style={{ transform: `translateX(-${currentTestimonial * 100}%)` }}
              >
                {testimonials.map((testimonial, index) => (
                  <div key={testimonial.id} className="w-1/4 flex-shrink-0 px-3">
                    <div className="relative overflow-hidden rounded-2xl">
                      <img
                        src={testimonial.image}
                        alt={testimonial.alt}
                        className="w-full h-96 md:h-[500px] object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Mobile Carousel */}
            <div className="md:hidden overflow-hidden rounded-3xl">
              <div 
                className="flex transition-transform duration-500 ease-in-out"
                style={{ transform: `translateX(-${currentTestimonial * 100}%)` }}
              >
                {testimonials.map((testimonial, index) => (
                  <div key={testimonial.id} className="w-full flex-shrink-0 px-3">
                    <div className="relative overflow-hidden rounded-2xl">
                      <img
                        src={testimonial.image}
                        alt={testimonial.alt}
                        className="w-full h-96 object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>            {/* Enhanced Navigation Arrows */}
            <button
              onClick={() => {
                if (window.innerWidth < 768) {
                  // Mobile: navigate through individual images
                  setCurrentTestimonial(currentTestimonial > 0 ? currentTestimonial - 1 : totalFramesMobile - 1);
                } else {
                  // Desktop: navigate through frames of 4 images
                  setCurrentTestimonial(currentTestimonial > 0 ? currentTestimonial - 1 : totalFrames - 1);
                }
              }}
              className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-white/90 backdrop-blur-sm border border-gray-200 rounded-full p-4 shadow-xl hover:bg-white hover:shadow-2xl transition-all duration-300 group"
            >
              <ChevronLeft size={28} className="text-gray-700 group-hover:text-[#22939e] transition-colors duration-200" />
            </button>
            <button
              onClick={() => {
                if (window.innerWidth < 768) {
                  // Mobile: navigate through individual images
                  setCurrentTestimonial(currentTestimonial < totalFramesMobile - 1 ? currentTestimonial + 1 : 0);
                } else {
                  // Desktop: navigate through frames of 4 images
                  setCurrentTestimonial(currentTestimonial < totalFrames - 1 ? currentTestimonial + 1 : 0);
                }
              }}
              className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-white/90 backdrop-blur-sm border border-gray-200 rounded-full p-4 shadow-xl hover:bg-white hover:shadow-2xl transition-all duration-300 group"
            >
              <ChevronRight size={28} className="text-gray-700 group-hover:text-[#22939e] transition-colors duration-200" />
            </button>
          </div>          {/* Enhanced Dots Indicator */}
          {/* Desktop Dots */}
          <div className="hidden md:flex justify-center space-x-3 mt-12">
            {Array.from({ length: totalFrames }).map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentTestimonial(index)}
                className={`w-4 h-4 rounded-full transition-all duration-300 ${
                  index === currentTestimonial 
                    ? 'bg-[#22939e] scale-125 shadow-lg' 
                    : 'bg-gray-300 hover:bg-gray-400 hover:scale-110'
                }`}
              />
            ))}
          </div>
          
          {/* Mobile Dots */}
          <div className="md:hidden flex justify-center space-x-3 mt-12">
            {Array.from({ length: totalFramesMobile }).map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentTestimonial(index)}
                className={`w-4 h-4 rounded-full transition-all duration-300 ${
                  index === currentTestimonial 
                    ? 'bg-[#22939e] scale-125 shadow-lg' 
                    : 'bg-gray-300 hover:bg-gray-400 hover:scale-110'
                }`}
              />
            ))}
          </div></div>
      </section>
    </div>
  );
};

export default Home;
