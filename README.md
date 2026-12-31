# REFOUND

**Campus Lost & Found Management System**: aplikasi web untuk melaporkan, mencari, dan mengklaim barang hilang maupun temuan di lingkungan kampus. Proyek mata kuliah Basis Data 2, Teknik Informatika, Universitas Darussalam Gontor.

## Fitur
- **Pengunjung:** melihat daftar barang yang sudah diverifikasi, mencari, memfilter, dan melihat detail.
- **Pengguna:** register, login, melaporkan barang, mengajukan klaim, melihat riwayat laporan dan klaim.
- **Admin:** memverifikasi dan menghapus laporan, memproses klaim, mengubah role pengguna.

## API eksternal
Cuaca kampus di dashboard dari [Open-Meteo](https://open-meteo.com) (tanpa API key).

## Teknologi
HTML, Tailwind CSS 4, JavaScript, PHP 8, MongoDB, library `mongodb/mongodb` dan `vlucas/phpdotenv`.

## Menjalankan
1. Siapkan PHP 8+, ekstensi PHP `mongodb`, Composer, dan MongoDB yang sedang berjalan.
2. Install dependensi: `cd server && composer install`
3. Buat file `server/.env`:
   ```
   MONGODB_URI=mongodb://127.0.0.1:27017
   MONGODB_DATABASE=refound
   ```
4. Dari folder utama: `php -S localhost:8000 router.php`, lalu buka http://localhost:8000
5. Untuk membuat admin, register dulu, jalankan `php server/make-admin.php emailkamu`, lalu login ulang.

Jika tampilan diubah, build ulang CSS:
```
cd client
npm install
npx @tailwindcss/cli -i css/style.css -o css/output.css --watch
```

## Struktur
```
client/        halaman (pages/), JavaScript (js/), CSS (css/)
server/        index.php (router API), controllers/, config/
router.php     router untuk server lokal
```

## Dokumentasi
- [PROJECT_SPEC.md](PROJECT_SPEC.md): kebutuhan, basis data, dan API
- [DESIGN.md](DESIGN.md): panduan tampilan

## Tim
| Nama | NIM |
|---|---|
| Maulia Iswari Kaulika | 462025618122 |
| Syifa Elsa Khoirunissa | 462025618133 |
| Wafira Marsha Fatiha | 462025618134 |