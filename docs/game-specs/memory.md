# Spesifikasi GameIn — Memory

Status: **draft, menunggu approval visual** · Diperbarui 2026-10-20
Sumber angka: `rea/memory-kiloo-pair-up/FINDINGS.md`

## Identitas

| Item | Nilai |
|---|---|
| Pilar | **Main** — rekreasi singkat |
| Mekanik tanda tangan | **Jejak Ingatan** |
| Tahap | **8**, papan membesar bertahap |
| Simbol | **24**, semuanya digambar lewat kode |
| Gaya visual | Herbarium: kertas tua, tinta cokelat, wash tanaman kering |
| Timer | **hanya tahap terakhir** |
| Audio | Sintesis Web Audio, nol file |

## Mekanik tanda tangan: Jejak Ingatan

Kiloo Pair Up sudah punya pengali streak + bonus efisiensi. Memory GameIn
memakai mekanik yang **tidak dimiliki Kiloo**:

1. Dua kartu dibuka, tidak cocok → **keduanya menyimpan bayangan simbolnya**
   di punggung kartu.
2. Bayangan itu **memudar dalam 7 detik** lalu hilang.
3. Membuka kembali kartu tersebut **menghapus jejaknya** (kamu sedang melihatnya).
4. Mengurangi nyawa tidak ada — kesalahan tidak dihukum mati, tapi diberi
   informasi yang **sementara**.

### Kenapa harus memudar

Ini keputusan keseimbangan yang kritis. **Tanpa peluruhan**, mekanik ini
merusak permainan: setelah ~20 kesalahan, semua kartu bertanda dan papan jadi
terbuka — tidak ada lagi yang perlu diingat.

Dengan peluruhan 7 detik:
- Kesalahan tetap berguna (kamu punya waktu menghafal).
- Tapi tidak permanen, jadi ingatan tetap dituntut.
- Pemain yang menghafal dengan baik tetap menang jauh lebih besar.

## Angka tuning

| Parameter | Nilai | Asal |
|---|---|---|
| Durasi balik kartu | **300 ms** | REA `FLIPMS` |
| Kunci setelah cocok | **360 ms** | REA `FLIPMS + 60` |
| Kunci setelah salah | **820 ms** | REA `WRONGMS` |
| Peluruhan jejak | **7 000 ms** | GameIn (baru) |
| Opasitas awal jejak | **0,72** | GameIn |
| Jarak antar kartu | 3–3,8% sel | — |
| Rasio kartu | 0,62–1,42 (maks) | kartu remi ≈ 1,4 |

**Dua durasi kunci berbeda** adalah pelajaran dari REA: setelah cocok pemain
tidak perlu waktu menghafal (360 ms cukup), setelah salah justru butuh
(820 ms). Bukan angka sembarang.

### Tahap

| # | Nama | Grid landscape | Kartu |
|---|---|---|---|
| 1 | Dapur | 4×3 | 12 |
| 2 | Pekarangan | 4×4 | 16 |
| 3 | Kebun | 5×4 | 20 |
| 4 | Tepi Sungai | 6×4 | 24 |
| 5 | Rawa | 6×5 | 30 |
| 6 | Hutan Datar | 6×6 | 36 |
| 7 | Lereng | 7×6 | 42 |
| 8 | Puncak | 8×6 | 48 |

Portrait **tidak** sekadar menukar kolom/baris. Bentuk grid dipilih dengan
`bestShape(cards, availW, availH)`: coba semua pasangan faktor, hitung ukuran
kartu yang dihasilkan, ambil yang terbaik. Tidak ada tebakan.

**Skor pemilihan = LUAS kartu**, bukan sisi terpendek. Luas paling dekat dengan
apa yang dilihat pemain (bidang ilustrasi). Dengan sisi terpendek, bentuk 9×4
menang atas 6×6 padahal ilustrasinya justru lebih kecil — itu bug nyata yang
pernah terjadi di tahap 6.

`bestShape()` dan `layout()` memakai **`cardSizeFor()` yang sama**, jadi bentuk
yang dipilih mustahil berbeda dari bentuk yang digambar.

### Kartu mengecil tiap tahap (wajib)

| Tahap | 1366×768 | 390×844 |
|---|---|---|
| 1 | 293×194 | 117×167 |
| 2 | 219×145 | 88×125 |
| 3 | 219×145 | 88×125 |
| 4 | 207×145 | 88×113 |
| 5 | 175×116 | 70×99 |
| 6 | 147×97 | 59×83 |
| 7 | 147×97 | 59×83 |
| 8 | 147×97 | 59×83 |

**Pengunci rasio kartu hanya boleh MENYUSUTKAN sisi yang berlebih.** Kalau ia
membesarkan sisi lain (`cardH = cardW * 0.62`), papan meluber keluar bidang dan
baris terbawah terpotong — itu bug yang dilaporkan user di tahap 2, 3, 5, 7.

### Skor

```js
mult = 1 + 0.5 × min(streak − 1, 4)   // ×1,0 → ×3,0
gain = round(100 × mult)

bonus = round(1200 × (pairs×2) / max(pairs×2, flips))
```

| Streak | Pengali | Poin |
|---|---|---|
| 1 | ×1,0 | 100 |
| 2 | ×1,5 | 150 |
| 3 | ×2,0 | 200 |
| 4 | ×2,5 | 250 |
| 5+ | **×3,0** | 300 |

Bonus efisiensi maksimum **1 200** saat setiap kartu dibuka tepat sekali.
Rumus ini **persis** dari REA (dibaca dari `resolve()` dan `finish()`).

## Visual

### Meja

Felt hijau tua dengan serat dua arah, noda lembap halus, satu sumber cahaya
dari atas, dan vignette. Bukan bidang hitam datar.

### Kertas kartu

**Depan:** gradien kertas (`#EFE6CC` → `#E6DAB9` → `#D6C8A2`), serat kertas,
bercak usia, bingkai spesimen ganda, dan garis label di bawah ilustrasi.

**Belakang:** kertas lebih gelap (`#2A3324`) dengan serat diagonal dan **satu
emblem daun** dalam lingkaran tipis. Versi pertama memakai kisi daun berulang;
hasilnya ramai dan terbaca seperti wallpaper murah, bukan punggung kartu.

### Ilustrasi: 24 simbol botani, digambar lewat kode

Ini pembeda utama dari game web lain. Semua digambar dengan path canvas, dua
lapis seperti ilustrator botani bekerja:

1. **WASH** — bidang warna basah, sedikit meluber keluar garis.
2. **INK** — garis tinta cokelat di atasnya.

Ditambah urat, titik butir, dan goresan supaya terasa digambar tangan.

| Nama | Objek |
|---|---|
| Daun | daun lebar diagonal, urat menyirip |
| Pakis | tulang melengkung + pinnae + ujung menggulung |
| Semanggi | tiga daun jantung |
| Bunga Lima | lima kelopak membulat, benang sari |
| Matahari | dua baris kelopak membulat, cakram berbiji |
| Jamur | tudung + bilah + bintik |
| Kerang Kayu | kipas dengan lengkung konsentris |
| Biji | buah bersayap + tudung bertekstur |
| Apel | bulat, lekuk atas, tangkai, daun |
| Beri | gugusan lima buah |
| Rumput | tujuh helai memancar |
| Kaktus | kolom + dua lengan + duri + bunga |
| Teratai | dua lapis kelopak + daun alas |
| Lonceng | tiga bunga lonceng menggantung |
| Maple | lima cuping, urat menjari |
| Tunas | kotiledon + daun sejati |
| Kerucut | sisik bertumpuk |
| Dandelion | bola benih memancar |
| Bambu | batang beruas + daun panjang |
| Gandum | bulir bertingkat + kumis |
| Tulip | cangkir tiga kelopak |
| Labu | bentuk pir berusuk |
| Sakura | lima kelopak berlekuk |
| Akar | umbi + serabut bercabang |

Warna wash: zaitun, oker, karat, mawar berdebu, sage, cokelat kayu, plum.
**Tidak ada hijau cerah** — spesimen kering, bukan tanaman hidup.

### Animasi balik 3D

Kartu berputar pada sumbu Y (`|cos(progress × π)|`), terangkat
`3% × tinggi kartu` di tengah putaran, dengan kilau melintas. Di tengah putaran
digambar **tepi tipis** supaya kartu tidak "hilang".

## Palet

| Peran | Nilai |
|---|---|
| Meja | `#161C14` |
| Meja dalam | `#0F130E` |
| Kertas | `#EFE6CC` |
| Kertas hangat | `#E6DAB9` |
| Tepi kertas | `#C9B98F` |
| Punggung kartu | `#2A3324` |
| Tinta | `#3B2F23` |
| Lime GameIn | `#C6F24E` |
| Emas (kartu cocok) | `#FFC65C` |
| Teks | `#F3F6EF` |

## Kontrol

Garis ganda menandai kartu terpilih. Wilayah status mengumumkan baris, kolom,
dan keadaan kartu. Nama simbol hanya disebut untuk kartu terbuka atau berpasangan.
Enter pada tombol menjalankan tombol itu. Ulang tahap mengembalikan skor awal
tahap. Untuk menghapus progres sesi, buka Jeda, pilih Mulai dari tahap pertama,
lalu konfirmasikan. Pencarian dan menu menjeda sesi sampai pemain melanjutkan.

| Input | Aksi |
|---|---|
| Klik / sentuh | buka kartu |
| `←` `→` `↑` `↓` | pindah pilihan |
| `Enter` / `Spasi` | buka kartu |
| `P` / `Esc` | jeda |
| `R` | ulang tahap |
| `M` | bisukan |

## Batas yang disengaja

- **Satu mode.** Tidak ada mode timed/daily/2 pemain (itu milik Kiloo).
- Timer hanya di tahap 8, sesuai keputusan user.
- Tidak ada AI lawan.
- Aset Kiloo **tidak** disalin. Yang diambil: angka durasi, rumus skor, pola
  teknis (dua durasi kunci, bonus efisiensi, cache glyph).

## Yang belum terverifikasi

- Belum dimainkan manusia.
- Audio belum pernah didengar.
- Belum diuji di HP fisik; sentuh belum diuji jari nyata.
- Belum diuji Safari/Firefox; hanya Chromium.
- DPR 2 belum teruji.
