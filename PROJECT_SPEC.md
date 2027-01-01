# Spesifikasi Proyek REFOUND

## 1. Latar belakang
Informasi barang hilang di kampus tersebar di grup chat dan media sosial sehingga mudah tertumpuk dan sulit dicari. REFOUND menjadi pusat informasinya.

## 2. Arsitektur
Browser (HTML, JavaScript) → `fetch` JSON → `server/index.php?action=...` (PHP) → MongoDB.

Autentikasi memakai session PHP dengan cookie HttpOnly dan SameSite=Lax. Password disimpan dengan `password_hash`.

## 3. Hak akses
| Fitur | Pengunjung | Pengguna | Admin |
|---|:-:|:-:|:-:|
| Lihat, cari, filter barang | ✓ | ✓ | ✓ |
| Lapor dan klaim | - | ✓ | ✓ |
| Riwayat pribadi | - | ✓ | ✓ |
| Verifikasi, kelola klaim dan pengguna | - | - | ✓ |

## 4. Basis data
**users:** `_id`, `name`, `email` (unik), `password`, `role` (user/admin), `createdAt`

**items:** `_id`, `userId`, `type` (lost/found), `name`, `category`, `location`, `date`, `time`, `phone`, `reporterName`, `faculty`, `major`, `semester`, `description`, `image`, `status` (Dicari/Tersedia/Dikembalikan), `verificationStatus` (pending/approved/rejected), `createdAt`

**claims:** `_id`, `itemId`, `userId`, `proofDescription`, `status` (pending/approved/rejected), `adminNote`, `createdAt`

Relasi memakai ObjectId: satu user punya banyak item dan klaim, satu item punya banyak klaim.

## 5. API
Method: `GET` untuk `items`, `my-items`, `my-claims`, `me`, `admin-data`; `PUT` untuk `item-update`; `DELETE` untuk `item-delete` dan hapus oleh admin; `PATCH` untuk `admin-action` lain; sisanya `POST`. Selain `GET` memakai `Content-Type: application/json`.

Penghapusan memakai soft delete (field `deletedAt`).

| action | Akses | Isi permintaan |
|---|---|---|
| `register` | publik | name, email, password |
| `login`, `logout` | publik | email, password (login) |
| `items` | publik | - |
| `my-items`, `my-claims` | login | - |
| `item-create` | login | type, data barang, image (data URL) |
| `item-update` | pemilik | id, data barang |
| `item-delete` | pemilik | id |
| `claim-create` | login | itemId, proofDescription |
| `admin-data` | admin | - |
| `admin-action` | admin | target (item/claim/user), id, value, note |

## 6. Aturan bisnis
1. Laporan baru berstatus `pending` dan baru tampil publik setelah disetujui. Laporan yang diubah diverifikasi ulang.
2. Foto wajib untuk barang temuan (JPG/PNG, maks. 5 MB).
3. Klaim hanya untuk barang temuan yang tersedia dan bukan laporan sendiri.
4. Jika satu klaim disetujui, barang menjadi `Dikembalikan` dan klaim lain ditolak.
5. Nomor HP penemu hanya terlihat oleh pengklaim yang disetujui (selain penemu sendiri).
6. Serah terima dilakukan langsung. Tidak ada pengiriman atau pembayaran.

## 7. Pengujian (Black Box)
| Skenario | Hasil yang diharapkan | Status |
|---|---|---|
| Buka daftar barang tanpa login | tampil | belum diuji |
| Buka halaman lapor tanpa login | diarahkan ke login | belum diuji |
| Register dan login | berhasil jika data valid | belum diuji |
| Kirim laporan | tersimpan, status pending | belum diuji |
| Admin menyetujui laporan | tampil di daftar publik | belum diuji |
| Kirim klaim | tersimpan, status pending | belum diuji |
| Admin menyetujui klaim | barang Dikembalikan | belum diuji |
| Pengguna biasa memanggil API admin | ditolak (403) | belum diuji |
| Ubah/hapus laporan orang lain | ditolak | belum diuji |
| MongoDB mati | pesan kesalahan | belum diuji |

## 8. Catatan
- Barang hilang: penemu mengirim keterangan lewat `claim-create`; pemilik menandai kembali lewat `item-returned` (`PATCH`).
- Barang `Dikembalikan` disembunyikan dari daftar publik.
- `users.active` (boolean, default true) menandai akun nonaktif.
- API `me` (login): nama dan role. `admin-action` target user juga menerima `activate`, `deactivate`, `delete`.
- `login` menerima `remember` (sesi 30 hari).
- Belum: pengujian Black Box, ganti foto saat edit laporan.
