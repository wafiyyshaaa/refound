# Panduan Desain REFOUND

## Prinsip
Sederhana, mudah dipindai, dan nyaman di ponsel. Pengunjung bisa mencari barang tanpa login.

## Warna (`client/css/style.css`)
| Token | Kode | Pemakaian |
|---|---|---|
| primary | `#6C3CE9` | tombol utama, tautan, menu aktif |
| secondary | `#FFD447` | aksen logo dan banner |
| dark | `#241B3D` | teks dan panel gelap |
| background | `#F8F7FC` | latar halaman |

Label status memakai hijau (temuan/disetujui), merah (hilang/ditolak), dan kuning (menunggu). Status selalu ditulis dengan teks, tidak hanya warna.

## Tipografi
Font bawaan Tailwind (sans-serif sistem). Judul halaman `text-3xl font-extrabold`, judul kartu `font-bold`, isi `text-sm`, keterangan `text-xs text-gray-500`.

## Komponen
- **Logo:** teks "REFOUND." dengan "RE" ungu dan titik kuning.
- **Tombol utama:** latar primary, teks putih, `rounded-xl` (tombol login `rounded-full`).
- **Kartu:** putih, `rounded-2xl`, border `gray-100`.
- **Input:** border `gray-200`, `rounded-xl`, selalu berlabel.
- **Detail barang:** dialog di tengah layar dengan tombol Tutup dan Ajukan klaim.

## Tata letak
Lebar maksimal `max-w-7xl` untuk daftar, `max-w-xl` untuk formulir. Daftar barang 2 kolom di ponsel dan 4 kolom mulai ukuran `md`.

## Halaman (`client/pages/`)
| Halaman | File | Akses |
|---|---|---|
| Dashboard | `dashboard.html` | publik |
| Barang hilang / temuan | `lost-items.html`, `found-items.html` | publik |
| Login / Register | `login.html`, `register.html` | publik |
| Lapor barang | `report-item.html` | login |
| Klaim | `claim.html` | login |
| Riwayat | `my-reports.html`, `claim-history.html` | login |
| Admin | `admin.html` | admin |