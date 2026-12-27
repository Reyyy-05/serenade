# Strategi SEO & Keterhubungan Instagram (`bandaneira` <-> `@official.serenade`)

Agar wisatawan yang mengetik kata kunci **bandaneira**, **banda neira**, **cafe banda neira**, atau **kopi bandaneira** menemukan website sekaligus akun Instagram `@official.serenade`, kerangka berikut sudah dipasang di kode dan perlu dilengkapi saat peluncuran:

## 1. Mengapa Keyword `bandaneira` Sulit Ditembus Tanpa Disambiguasi
Di hasil pencarian Google dan media sosial, kata **Banda Neira** didominasi oleh grup musik indie-folk Banda Neira serta artikel wisata sejarah umum. Supaya mesin pencari mengenali website ini sebagai **tempat fisik kafe di Pulau Banda Neira** sekaligus mengaitkannya dengan `@official.serenade`:
- Di [index.html](index.html), skema JSON-LD `@type: "CafeOrCoffeeShop"` sudah memasang properti `sameAs: ["https://www.instagram.com/official.serenade/"]` dan `alternateName` (`Serenade Cafe Banda Neira`, `Serenade Bandaneira`).
- Tag `<link rel="me" href="https://www.instagram.com/official.serenade/">` dan tautan `rel="noopener noreferrer me"` menguatkan sinyal identitas dua arah.
- Konten halaman menggunakan frasa alami wisatawan tanpa spam kata kunci: `Banda Neira`, `Bandaneira`, `Benteng Belgica`, `Lava Flow`, `Pelabuhan Banda Neira`, `kopi espresso`, dan `spaghetti`.

## 2. Daftar Tugas Pemilik Sebelum Tayang ke Publik (Wajib Diisi)
1. **Ganti Placeholder `[VERIFIKASI PEMILIK]` / `[HARGA RESMI]`:**
   - Nama jalan/desa persis di Pulau Banda Neira (misalnya Kampung Nusantara atau Dwiwarna sesuai alamat nyata kafe).
   - Jam buka resmi WIT dan hari libur rutin jika ada.
   - Harga resmi menu kopi, spaghetti, olahan ayam, dan minuman penyegar.
   - Verifikasi nomor telepon direktori publik (`+62 821-9968-7709`) sebelum mengubahnya menjadi tautan `https://wa.me/...`.
2. **Ganti 3 Slot Foto Asli `@official.serenade`:**
   - Ganti kotak `.slot-placeholder` di `#instagram` dengan file foto asli berukuran terkompresi (`WebP`/`JPEG`, tetap beri `width` dan `height` serta `loading="lazy"` karena berada di bawah lipatan layar).
   - Isi `alt` foto secara deskriptif dengan konteks lokasi, misalnya: `Caffe latte dan suasana malam di Serenade Food & Beverage Banda Neira`.
3. **Sematkan Peta Google Maps Resmi & Domain:**
   - Ganti `https://example.com/` di [sitemap.xml](sitemap.xml), tambahkan URL domain di [robots.txt](robots.txt), dan tambahkan `<link rel="canonical">` serta `og:url` di [index.html](index.html).
   - Daftarkan Google Business Profile dengan nama **Serenade Food & Beverage** di Banda Neira, masukkan URL website resmi di kolom Website, dan tautkan link IG `@official.serenade`.

## 3. Optimasi di Akun Instagram `@official.serenade` (Agar IG Ikut Muncul Saat Dicari)
1. **Kolom Name (bukan hanya Bio):** Ubah *Display Name* IG menjadi `Serenade Cafe · Banda Neira` atau `Serenade Coffee & Bistro Banda Neira`. Kolom *Name* di IG sangat berat bobotnya untuk pencarian IG maupun indeks Google.
2. **Kolom Website Bio:** Pasang URL website ini langsung di bio `@official.serenade` (membuat sinyal tautan bolak-balik website <-> Instagram).
3. **Alt Text & Lokasi Geotag:** Aktifkan geotag **Banda Neira, Maluku** pada setiap unggahan baru dan gunakan variasi natural `#bandaneira` dan `#bandaneiracafe` tanpa menumpuk 30 hashtag berulang.
