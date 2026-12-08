# Panduan Uji Cepat — BAB IV (Pengujian)

Skrip `test-pengujian-bab4.mjs` mengulang **seluruh skenario pada Tabel 9** (21 skenario, ditambah 4 skenario pendukung) secara otomatis, sekaligus mencetak output yang bisa langsung di-screenshot.

## A. Satu tombol (otomatis penuh)

```powershell
# Windows PowerShell — jalankan dari folder perpustakaan-digital/
npm run test:bab4
```

Perintah di atas menjalankan `scripts/run-bab4.mjs`, yang:

1. build proyek (`nest build`) — 15 detik pertama;
2. menjalankan server **baru** di port `3100` (port 3000 tidak terganggu);
3. menunggu sampai server siap;
4. menjalankan semua skenario pengujian;
5. menutup server otomatis dan mengembalikan exit code (0 = semua lulus).

## B. Manual dua terminal (untuk screenshot Postman/terminal)

```bash
# Terminal 1
npm run start:dev          # tunggu "Nest application successfully started"

# Terminal 2
node test-pengujian-bab4.mjs
```

> Penting: jalankan ulang server sebelum mengulang skrip. Data bersifat *in-memory*, sehingga stok buku #1 tersisa 1 dan 3 peminjaman aktif milik anggota #1 bila server tidak di-restart.

## B2. Per skenario (hasil mirip `curl -i`)

Bila ingin mengambil satu tangkapan layar per skenario, gunakan `tes-curl.mjs`:

```powershell
node tes-curl.mjs            # daftar 36 skenario beserta nomornya
node tes-curl.mjs 1.3        # satu skenario: GET /books/99 (404)
node tes-curl.mjs semua      # jalankan berurutan sesuai CURL-TESTS.md
```

Keluaran berisi baris `curl` yang diwakili, status harapan vs didapat, header respons, dan body JSON — cukup
di-screenshot. Nomor skenario sama dengan nomor bagian pada `CURL-TESTS.md` (mis. `3.8` = uji batas kuota).
Penjelasan lengkap tiap skenario ada di `CURL-TESTS.md`.

## C. Opsi

| Opsi | Default | Keterangan |
|:---|:---|:---|
| `BASE_URL` | `http://localhost:3000` | Alamat server |
| `MAX_LOAN` | `400` (mode manual) | Batas waktu tunggu server pada mode otomatis |

```bash
BASE_URL=http://localhost:3100 node test-pengujian-bab4.mjs
```

## D. Yang dicetak oleh skrip

| Kolom | Arti |
|:---|:---|
| `✔` / `✖` | Skenario lulus / gagal |
| Nomor `#1`–`#21` | Sesuai nomor pada Tabel 9, sehingga mudah dipasangkan dengan screenshot |
| Status | Kode HTTP aktual yang diterima |
| Keterangan | Bukti efek samping: perubahan stok (`3 -> 2`) atau jumlah peminjaman aktif |

Contoh keluaran:

```text
│ ✔ #13 Pinjam valid               POST /loans  {bookId:1, memberId:1} LULUS
│    201 — returnDate null, stok buku #1: 3 -> 2
│ ✔ #17c Pinjam ke-4 (ditolak)    POST /loans  {bookId:1, memberId:1} LULUS
│    400 — ditolak sebelum stok dikurangi (stok tetap 0)
│ ✔ #19 Pengembalian               PATCH /loans/1/return LULUS
│    200 — returnDate terisi, stok buku #1: 0 -> 1
```

## E. Tanpa Node.js (cURL murni)

Seluruh langkah yang menurut **Tabel 9** boleh disalin ke terminal. Urutannya wajib, karena skimario berkaitan dengan *state*.

```bash
# 1  GET /books
curl -i http://localhost:3000/books
# 2  GET /books/1
curl -i http://localhost:3000/books/1
# 3  GET /books/99                       -> 404
curl -i http://localhost:3000/books/99
# 4  GET /books/abc                      -> 400 (ParseIntPipe)
curl -i http://localhost:3000/books/abc

# 5  POST /books (valid)                 -> 201
curl -i -X POST http://localhost:3000/books \
  -H "Content-Type: application/json" \
  -d "{\"title\":\"The Pragmatic Programmer\",\"author\":\"Andrew Hunt\",\"isbn\":\"978-0201616224\",\"stock\":2}"
# 6  POST /books (stok negatif)          -> 400
curl -i -X POST http://localhost:3000/books \
  -H "Content-Type: application/json" \
  -d "{\"title\":\"Buku Uji\",\"author\":\"Penulis\",\"isbn\":\"978-0000000099\",\"stock\":-5}"
# 7  POST /books (field kosong)          -> 400
curl -i -X POST http://localhost:3000/books \
  -H "Content-Type: application/json" \
  -d "{\"title\":\"\",\"author\":\"\",\"isbn\":\"\",\"stock\":1}"
# 8  POST /books (ISBN duplikat)         -> 400
curl -i -X POST http://localhost:3000/books \
  -H "Content-Type: application/json" \
  -d "{\"title\":\"Clean Code Duplikat\",\"author\":\"Robert C. Martin\",\"isbn\":\"978-0132350884\",\"stock\":1}"

# 9  GET /members
curl -i http://localhost:3000/members
# 10 GET /members/99                     -> 404
curl -i http://localhost:3000/members/99
# 11 POST /members (valid)               -> 201
curl -i -X POST http://localhost:3000/members \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Dewi Lestari\",\"email\":\"dewi.lestari@example.com\",\"memberType\":\"MAHASISWA\"}"
# 12 POST /members (email salah)         -> 400
curl -i -X POST http://localhost:3000/members \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Email Salah\",\"email\":\"bukan-email\",\"memberType\":\"UMUM\"}"

# 13 POST /loans (valid)                 -> 201, stok buku #1: 3 -> 2
curl -i -X POST http://localhost:3000/loans \
  -H "Content-Type: application/json" -d "{\"bookId\":1,\"memberId\":1}"
# 14 POST /loans (buku tidak ada)        -> 404
curl -i -X POST http://localhost:3000/loans \
  -H "Content-Type: application/json" -d "{\"bookId\":99,\"memberId\":1}"
# 15 POST /loans (anggota tidak ada)     -> 404
curl -i -X POST http://localhost:3000/loans \
  -H "Content-Type: application/json" -d "{\"bookId\":1,\"memberId\":99}"
# 16 POST /loans (stok habis, buku #3)   -> 400
curl -i -X POST http://localhost:3000/loans \
  -H "Content-Type: application/json" -d "{\"bookId\":3,\"memberId\":2}"

# 17 pinjaman ke-2 dan ke-3              -> 201, stok 2 -> 1 -> 0
curl -i -X POST http://localhost:3000/loans \
  -H "Content-Type: application/json" -d "{\"bookId\":1,\"memberId\":1}"
curl -i -X POST http://localhost:3000/loans \
  -H "Content-Type: application/json" -d "{\"bookId\":1,\"memberId\":1}"
# 17 pinjaman ke-4                       -> 400 (kuota 3), stok tetap 0
curl -i -X POST http://localhost:3000/loans \
  -H "Content-Type: application/json" -d "{\"bookId\":1,\"memberId\":1}"

# 18 GET /loans/member/1/active          -> 200 (3 transaksi)
curl -i http://localhost:3000/loans/member/1/active

# 19 PATCH /loans/1/return               -> 200, stok buku #1: 0 -> 1
curl -i -X PATCH http://localhost:3000/loans/1/return
# 20 PATCH /loans/1/return (lagi)        -> 400, stok tetap 1
curl -i -X PATCH http://localhost:3000/loans/1/return
# 21 PATCH /loans/999/return             -> 404
curl -i -X PATCH http://localhost:3000/loans/999/return

# 22 GET /loans/member/1/active (ulang)  -> 200 (2 transaksi, #1 hilang)
curl -i http://localhost:3000/loans/member/1/active
```

Catatan untuk PowerShell: ganti `\` di akhir baris dengan `` ` `` (backtick), atau tulis `curl -i -X POST ... -d '{...}'` dalam satu baris.

## F. Hasil yang sudah diverifikasi

| Pemeriksaan | Hasil |
|:---|:---|
| Server merakit seluruh modul (`Nest application successfully started`) | ✅ |
| 25 skenario skrip pada server baru | ✅ 25/25 lulus (100%) |
| Pengujian ulang tanpa restart server | ⚠️ 14/25 — membuktikan kebutuhan *fresh start* |
| `npm run test` (unit test) | ✅ 19/19 |
| `npm run test:e2e` | ✅ 7/7 |
| `npx tsc --noEmit` | ✅ tanpa error |

## G. Pemetaan skenario ke tangkapan layar

| Gambar | Skenario skrip | Saran screenshot |
|:---:|:---|:---|
| 14 | — | Log `npm run start:dev` saat server menyala |
| 15 | #1 | Baris `#1 … GET /books` |
| 16 | #3 | Baris `#3 … 404` |
| 17 | #4 | Baris `#4 … 400` |
| 18 | #6 | Baris `#6 … 400` |
| 19 | #13 | Baris `#13 … 201` |
| 20 | #14 | Baris `#14 … 404` |
| 21 | #16 | Baris `#16 … 400` |
| 22 | #17c | Baris `#17c … 400` + stok tetap 0 |
| 23 | #19 | Baris `#19 … 200` + stok 0 → 1 |
| 24 | #18 + #22 | 3 transaksi aktif → 2 transaksi |
| 25 | — | Log server `[LoansService] WARN …` saat #17c |
| 26 | — | Keluaran `git log --oneline --graph --decorate --all` |
