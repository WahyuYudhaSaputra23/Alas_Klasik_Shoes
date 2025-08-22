# ALAS KLASIK - Sistem Manajemen Dashboard
## KOPI, CUCI - Dashboard Manajemen Layanan Cuci Sepatu

![Dashboard Preview](https://img.shields.io/badge/React-18.0+-blue.svg)
![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.0+-38B2AC.svg)
![Vite](https://img.shields.io/badge/Vite-5.0+-646CFF.svg)

## 📋 Deskripsi Proyek

ALAS KLASIK adalah sistem dashboard modern untuk manajemen layanan cuci sepatu yang dibangun menggunakan **React.js**, **Tailwind CSS**, dan **Vite**. Aplikasi ini menyediakan antarmuka yang responsif dan user-friendly untuk mengelola pesanan, layanan, pengguna, laporan, dan pengaturan bisnis cuci sepatu.

## 🚀 Fitur Utama

### 🔐 **Halaman Login**
- Sistem autentikasi yang aman
- Interface login yang modern dan responsif
- Validasi form dengan feedback visual

### 📊 **Dashboard Utama**
- **Ringkasan Statistik**: Menampilkan metrik penting bisnis
- **Grafik Trend Pendapatan**: Visualisasi pendapatan bulanan
- **Chart Layanan Populer**: Diagram layanan yang paling diminati
- **Tabel Pengguna**: Overview pengguna terdaftar dengan paginasi

### 📦 **Manajemen Pesanan (Pesanan)**
- **CRUD Operations**: Create, Read, Update, Delete pesanan
- **Filter & Pencarian**: Filter berdasarkan status dan pencarian by ID/nama
- **Status Tracking**: 
  - Menunggu
  - Dalam Proses  
  - Selesai
  - Siap Diambil
- **Status Pembayaran**: Lunas, Belum Bayar, DP 50%
- **Action Buttons**:
  - 🖨️ **Print**: Cetak invoice/faktur
  - 📱 **WhatsApp**: Kirim notifikasi via WhatsApp
  - 👁️ **Detail**: Lihat rincian pesanan lengkap
  - 🗑️ **Delete**: Hapus pesanan dengan konfirmasi modal
- **Modal Konfirmasi**: Konfirmasi penghapusan dengan warning icon

### ⚙️ **Manajemen Layanan (Layanan)**
- **CRUD Operations**: Kelola jenis layanan cuci sepatu
- **Informasi Layanan**: 
  - Nama layanan
  - Deskripsi detail
  - Harga layanan
  - Perkiraan waktu pengerjaan
  - Upload gambar layanan
- **Filter & Pencarian**: Cari layanan berdasarkan nama
- **Modal Forms**: 
  - Add modal untuk tambah layanan baru
  - Edit modal dengan pre-populated data
  - Delete confirmation modal
- **Validasi Form**: Validasi lengkap untuk semua field

### 👥 **Manajemen Pengguna (Pengguna)**
- **CRUD Operations**: Kelola data pelanggan
- **Informasi Pengguna**:
  - Nama lengkap
  - Email
  - Nomor telepon
  - Alamat lengkap
- **Modal Management**: Add, edit, dan delete dengan modal forms
- **Search & Filter**: Pencarian berdasarkan nama atau email
- **Validasi Data**: Validasi email dan nomor telepon

### 📊 **Sistem Laporan (Laporan)**
- **Filter Laporan**: Filter berdasarkan periode tanggal
- **Ringkasan Keuangan**:
  - Total Pendapatan
  - Total Pesanan
  - Nilai Rata-rata Transaksi
- **Export Options**: Export laporan ke PDF/Excel (future feature)
- **Grafik Analytics**: Visualisasi data penjualan

### ⚙️ **Pengaturan Sistem (Pengaturan)**
- **Konfigurasi Aplikasi**: Settings global aplikasi
- **User Preferences**: Pengaturan preferensi pengguna
- **System Configuration**: Konfigurasi sistem dan bisnis

### 🖨️ **Halaman Cetak (Print/Invoice)**
- **Professional Invoice Layout**: Layout faktur yang profesional
- **Detail Lengkap**: Informasi lengkap pesanan dan layanan
- **Print-Ready**: Optimized untuk pencetakan
- **Company Branding**: Logo dan informasi perusahaan

## 🛠️ Teknologi yang Digunakan

- **Frontend Framework**: React.js 18+
- **Styling**: Tailwind CSS 3+
- **Build Tool**: Vite 5+
- **Icons**: Lucide React
- **Routing**: Single Page Application (SPA)
- **State Management**: React Hooks (useState, useEffect)

## 📁 Struktur Proyek

```
sistem-alasklasik/
├── public/
│   └── index.html
├── src/
│   ├── App.js                    # Komponen utama & routing
│   ├── main.js                   # Entry point aplikasi
│   ├── components/               # Komponen reusable
│   │   ├── Header.js            # Header dengan breadcrumb
│   │   ├── Sidebar.js           # Navigation sidebar
│   │   ├── Layout.js            # Layout wrapper
│   │   ├── MetricCard.js        # Card untuk metrik
│   │   ├── TrendChart.js        # Chart trend pendapatan
│   │   ├── PopularServicesChart.js # Chart layanan populer
│   │   ├── UserTable.js         # Tabel pengguna
│   │   └── index.js             # Export semua komponen
│   ├── pages/                   # Halaman aplikasi
│   │   ├── Login.js             # Halaman login
│   │   ├── Dashboard.js         # Dashboard utama
│   │   ├── Pesanan.js           # Manajemen pesanan
│   │   ├── TambahPesanan.js     # Form tambah pesanan
│   │   ├── DetailPesanan.js     # Detail pesanan
│   │   ├── Layanan.js           # Manajemen layanan
│   │   ├── Pengguna.js          # Manajemen pengguna  
│   │   ├── Laporan.js           # Sistem laporan
│   │   ├── Print.js             # Halaman cetak invoice
│   │   ├── Pengaturan.js        # Pengaturan sistem
│   │   └── index.js             # Export semua pages
│   ├── assets/
│   │   └── styles/
│   │       └── index.css        # Global styles & Tailwind
│   └── utils/
│       └── api.js               # API utilities (future)
├── package.json                 # Dependencies & scripts
├── vite.config.js              # Vite configuration
├── tailwind.config.js          # Tailwind configuration
├── postcss.config.js           # PostCSS configuration
├── .gitignore                  # Git ignore rules
└── README.md                   # Dokumentasi proyek
```

## 🔧 Instalasi & Setup

### Prerequisites
Pastikan Anda telah menginstall:
- **Node.js** (versi 18.0 atau lebih baru)
- **npm** (versi 8.0 atau lebih baru) atau **yarn**

### Langkah Instalasi

1. **Clone Repository**
   ```bash
   git clone <URL_REPOSITORY>
   cd sistem-alasklasik
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```
   atau menggunakan yarn:
   ```bash
   yarn install
   ```

3. **Jalankan Development Server**
   ```bash
   npm run dev
   ```
   atau:
   ```bash
   yarn dev
   ```

4. **Akses Aplikasi**
   Buka browser dan akses: `http://localhost:5173`

## 📜 Available Scripts

```bash
# Menjalankan development server
npm run dev

# Build aplikasi untuk production
npm run build

# Preview build production
npm run preview

# Lint code (jika menggunakan ESLint)
npm run lint
```

## 🎨 Kustomisasi Styling

### Tailwind CSS Configuration
File `tailwind.config.js` sudah dikonfigurasi dengan:
- Custom colors untuk brand ALAS KLASIK
- Responsive breakpoints
- Custom spacing dan typography

### Color Scheme
- **Primary**: `#22939e` (Teal)
- **Secondary**: `#ff9500` (Orange)
- **Success**: `#00b32c` (Green)
- **Warning**: `#ff3b30` (Red)
- **Info**: `#007aff` (Blue)

## 🚀 Deployment

### Build untuk Production
```bash
npm run build
```

File hasil build akan tersimpan di folder `dist/` yang siap untuk di-deploy ke:
- **Netlify**
- **Vercel** 
- **GitHub Pages**
- **Firebase Hosting**
- **Server tradisional**

### Environment Variables
Buat file `.env` untuk konfigurasi environment:
```env
VITE_API_URL=http://localhost:3001
VITE_APP_NAME=ALAS KLASIK
```

## 🔮 Future Enhancements

- [ ] **Backend Integration**: Integrasi dengan REST API
- [ ] **Real-time Updates**: WebSocket untuk update real-time
- [ ] **Authentication**: Sistem login yang terintegrasi dengan backend
- [ ] **Export Features**: Export laporan ke PDF/Excel
- [ ] **WhatsApp Integration**: Integrasi WhatsApp Business API
- [ ] **Email Notifications**: Sistem notifikasi email
- [ ] **Multi-language**: Support bahasa Indonesia dan Inggris
- [ ] **Dark Mode**: Theme switching
- [ ] **Mobile App**: React Native version

## 🤝 Contributing

1. Fork repository ini
2. Buat feature branch (`git checkout -b feature/amazing-feature`)
3. Commit perubahan (`git commit -m 'Add amazing feature'`)
4. Push ke branch (`git push origin feature/amazing-feature`)
5. Buat Pull Request

## 📞 Support & Contact

Jika Anda menemukan bug atau memiliki saran, silakan:
- Buat **GitHub Issue**
- Contact: **admin@alasklasik.com**
- WhatsApp: **+62 xxx-xxxx-xxxx**

## 📄 License

Proyek ini dilisensikan di bawah [MIT License](LICENSE).

---

**ALAS KLASIK** - *Providing Modern Solutions for Shoe Cleaning Business Management*

© 2025 ALAS KLASIK. All rights reserved.