# Daftar Pengujian dengan curl — Sistem Perpustakaan Digital

Perintah pada bagian 1–5 ditulis dalam bentuk **bash** (kutip tunggal) dan dapat disalin apa adanya di
Git Bash / WSL / Linux. Hasil respons pada dokumen ini direkam langsung dari aplikasi yang berjalan,
bukan ditulis manual. Bagian **9** menyediakan skrip yang menjalankan seluruh skenario tanpa perlu
menyalin perintah.

> **Catatan Windows PowerShell 5.1:** `curl` adalah alias untuk `Invoke-WebRequest`, sehingga outputnya
> bukan seperti di dokumen ini — pakai **`curl.exe`**: `curl.exe -i http://localhost:3000/books`.
> Untuk perintah yang mengirim body JSON (semua `POST`/`PATCH`), gunakan **Git Bash** atau skrip pada
> bagian 9; kutip di dalam argumen `-d` tidak selalu tersampaikan utuh lewat PowerShell.

## 0. Persiapan

```bash
# Terminal 1
npm run start:dev      # atau: npm run build && node dist/main.js
```

> **Ingin lebih cepat?** Skrip `node tes-curl.mjs semua` menjalankan seluruh 36 skenario di bawah
> berurutan dan mencetak hasilnya seperti `curl -i` — lihat bagian [9](#9-menjalankan-pengujian-tanpa-menyalin-perintah).

Tunggu sampai muncul baris berikut (bukti seluruh modul dirakit oleh DI container):

```text
[Nest] 12345  - 13/12/2026, 10:02:35 PM     LOG [NestApplication] Nest application successfully started +1ms
[Nest] 12345  - 13/12/2026, 10:02:35 PM     LOG [Bootstrap] Perpustakaan Digital API berjalan di http://localhost:3000
```

Ringkasan endpoint:

| Modul | Method | Endpoint |
|:---|:---|:---|
| Books | GET, POST | `/books` |
| Books | GET, PATCH, DELETE | `/books/:id` |
| Members | GET, POST | `/members` |
| Members | GET, PATCH, DELETE | `/members/:id` |
| Loans | GET, POST | `/loans` |
| Loans | GET | `/loans/:id`, `/loans/member/:memberId`, `/loans/member/:memberId/active` |
| Loans | PATCH | `/loans/:id/return` |

Data awal (*seed*) yang tersedia — in-memory, **kembali ke kondisi ini setiap server di-restart**:

| id | Judul Buku | Penulis | ISBN | Stok |
|:---:|:---|:---|:---|:---:|
| 1 | Clean Code | Robert C. Martin | 978-0132350884 | 3 |
| 2 | Designing Data-Intensive Applications | Martin Kleppmann | 978-1449373320 | 2 |
| 3 | Refactoring | Martin Fowler | 978-0134757599 | **0** |

| id | Nama Anggota | Email | Jenis |
|:---:|:---|:---|:---|
| 1 | Budi Santoso | budi.santoso@example.com | MAHASISWA |
| 2 | Siti Aminah | siti.aminah@example.com | DOSEN |
| 3 | Agus Prakoso | agus.prakoso@example.com | UMUM |

> **Urutan pengujian penting.** Banyak perintah bergantung pada data yang dibuat perintah sebelumnya
> (mis. 2.6 mengubah stok buku #1 yang diverifikasi pada 5.3). Jalankan dari atas ke bawah, atau
> restart server untuk kembali ke data seed.

---

## 1. Books — `/books`

### 1.1 GET /books — 200 OK

```bash
curl -i http://localhost:3000/books
```

```json
[
  { "id": 1, "title": "Clean Code", "author": "Robert C. Martin", "isbn": "978-0132350884", "stock": 3 },
  { "id": 2, "title": "Designing Data-Intensive Applications", "author": "Martin Kleppmann", "isbn": "978-1449373320", "stock": 2 },
  { "id": 3, "title": "Refactoring", "author": "Martin Fowler", "isbn": "978-0134757599", "stock": 0 }
]
```

`BooksController.findAll()` hanya meneruskan panggilan ke `BooksService.findAll()`; NestJS menyerialisasikan
array JavaScript ke JSON secara otomatis.

> Di PowerShell, perintah di atas dapat langsung dipakai (`curl.exe -i http://localhost:3000/books`),
> karena tidak ada body yang perlu di-escape.

### 1.2 GET /books/1 — 200 OK

```bash
curl -i http://localhost:3000/books/1
```

```json
{ "id": 1, "title": "Clean Code", "author": "Robert C. Martin", "isbn": "978-0132350884", "stock": 3 }
```

### 1.3 GET /books/99 — 404 Not Found

```bash
curl -i http://localhost:3000/books/99
```

```json
{ "message": "Buku dengan id #99 tidak ditemukan", "error": "Not Found", "statusCode": 404 }
```

`BooksService.findOne()` melempar `NotFoundException`; exception filter bawaan NestJS memetakannya ke 404.

### 1.4 GET /books/abc — 400 Bad Request (`ParseIntPipe`)

```bash
curl -i http://localhost:3000/books/abc
```

```json
{ "message": "Validation failed (numeric string is expected)", "error": "Bad Request", "statusCode": 400 }
```

Pesan berasal dari `ParseIntPipe`, **bukan** dari service. Validasi parameter terjadi sebelum logika bisnis,
sehingga `BooksService` tidak pernah menerima `NaN`.

### 1.5 POST /books — 201 Created

```bash
curl -i -X POST http://localhost:3000/books \
  -H "Content-Type: application/json" \
  -d '{"title":"The Pragmatic Programmer","author":"Andrew Hunt","isbn":"978-0201616224","stock":2}'
```

```json
{ "id": 4, "title": "The Pragmatic Programmer", "author": "Andrew Hunt", "isbn": "978-0201616224", "stock": 2 }
```

`id` dibuat otomatis dari penghitung internal; buku baru mendapat id #4.

### 1.6 POST /books (stock negatif) — 400 Bad Request

```bash
curl -i -X POST http://localhost:3000/books \
  -H "Content-Type: application/json" \
  -d '{"title":"Buku Stok Negatif","author":"Penulis Uji","isbn":"978-0000000099","stock":-5}'
```

```json
{ "message": ["stock tidak boleh bernilai negatif"], "error": "Bad Request", "statusCode": 400 }
```

Request ditolak oleh `ValidationPipe` global + dekorator `@Min(0)` pada `CreateBookDto` — service tidak
sempat dipanggil sama sekali.

### 1.7 POST /books (field kosong) — 400 Bad Request

```bash
curl -i -X POST http://localhost:3000/books \
  -H "Content-Type: application/json" \
  -d '{"title":"","author":"","isbn":"","stock":1}'
```

```json
{
  "message": [
    "title tidak boleh kosong",
    "author tidak boleh kosong",
    "isbn tidak boleh kosong"
  ],
  "error": "Bad Request",
  "statusCode": 400
}
```

Tiga pesan sekaligus, semuanya berbahasa Indonesia karena setiap dekorator diberi opsi `message`.

### 1.8 POST /books (ISBN duplikat) — 400 Bad Request

```bash
curl -i -X POST http://localhost:3000/books \
  -H "Content-Type: application/json" \
  -d '{"title":"Clean Code Duplikat","author":"Robert C. Martin","isbn":"978-0132350884","stock":1}'
```

```json
{ "message": "ISBN 978-0132350884 sudah terdaftar pada buku \"Clean Code\"", "error": "Bad Request", "statusCode": 400 }
```

Ini **aturan bisnis**: format data valid, tetapi `BooksService.create()` menolak ISBN yang sudah ada.

### 1.9 PATCH /books/2 — 200 OK

```bash
curl -i -X PATCH http://localhost:3000/books/2 \
  -H "Content-Type: application/json" \
  -d '{"stock":7}'
```

```json
{ "id": 2, "title": "Designing Data-Intensive Applications", "author": "Martin Kleppmann", "isbn": "978-1449373320", "stock": 7 }
```

Pembaruan parsial: hanya `stock` yang dikirim, field lain tetap.

### 1.10 PATCH /books/99 — 404 Not Found

```bash
curl -i -X PATCH http://localhost:3000/books/99 \
  -H "Content-Type: application/json" \
  -d '{"stock":1}'
```

```json
{ "message": "Buku dengan id #99 tidak ditemukan", "error": "Not Found", "statusCode": 404 }
```

### 1.11 DELETE /books/4 — 200 OK

```bash
curl -i -X DELETE http://localhost:3000/books/4
```

```json
{ "id": 4, "deleted": true }
```

Buku #4 adalah buku yang ditambahkan pada 1.5 — bukti data in-memory benar-benar tersimpan antar-request.

---

## 2. Members — `/members`

### 2.1 GET /members — 200 OK

```bash
curl -i http://localhost:3000/members
```

```json
[
  { "id": 1, "name": "Budi Santoso", "email": "budi.santoso@example.com", "memberType": "MAHASISWA" },
  { "id": 2, "name": "Siti Aminah", "email": "siti.aminah@example.com", "memberType": "DOSEN" },
  { "id": 3, "name": "Agus Prakoso", "email": "agus.prakoso@example.com", "memberType": "UMUM" }
]
```

### 2.2 GET /members/1 — 200 OK

```bash
curl -i http://localhost:3000/members/1
```

```json
{ "id": 1, "name": "Budi Santoso", "email": "budi.santoso@example.com", "memberType": "MAHASISWA" }
```

### 2.3 GET /members/99 — 404 Not Found

```bash
curl -i http://localhost:3000/members/99
```

```json
{ "message": "Anggota dengan id #99 tidak ditemukan", "error": "Not Found", "statusCode": 404 }
```

### 2.4 POST /members — 201 Created

```bash
curl -i -X POST http://localhost:3000/members \
  -H "Content-Type: application/json" \
  -d '{"name":"Dewi Lestari","email":"dewi.lestari@example.com","memberType":"MAHASISWA"}'
```

```json
{ "id": 4, "name": "Dewi Lestari", "email": "dewi.lestari@example.com", "memberType": "MAHASISWA" }
```

### 2.5 POST /members (email tidak valid) — 400 Bad Request

```bash
curl -i -X POST http://localhost:3000/members \
  -H "Content-Type: application/json" \
  -d '{"name":"Email Salah","email":"bukan-email","memberType":"UMUM"}'
```

```json
{ "message": ["email tidak valid"], "error": "Bad Request", "statusCode": 400 }
```

### 2.6 POST /members (memberType tidak dikenal) — 400 Bad Request

```bash
curl -i -X POST http://localhost:3000/members \
  -H "Content-Type: application/json" \
  -d '{"name":"Tipe Salah","email":"tipe.salah@example.com","memberType":"ALUMNI"}'
```

```json
{ "message": ["memberType harus salah satu dari: MAHASISWA, DOSEN, UMUM"], "error": "Bad Request", "statusCode": 400 }
```

Dibatasi oleh `@IsIn(MEMBER_TYPES)` pada `CreateMemberDto`.

### 2.7 POST /members (email duplikat) — 400 Bad Request

```bash
curl -i -X POST http://localhost:3000/members \
  -H "Content-Type: application/json" \
  -d '{"name":"Dewi Lain","email":"dewi.lestari@example.com","memberType":"UMUM"}'
```

```json
{ "message": "Email dewi.lestari@example.com sudah terdaftar atas nama \"Dewi Lestari\"", "error": "Bad Request", "statusCode": 400 }
```

Membuktikan integritas email dari 2.4: `MembersService.create()` membandingkan email tanpa melihat
huruf besar/kecil.

---

## 3. Loans — `/loans`

### 3.1 GET /loans (masih kosong) — 200 OK

```bash
curl -i http://localhost:3000/loans
```

```json
[]
```

`LoansService` dimulai tanpa data seed agar skenario peminjaman dapat diamati langkah demi langkah.

### 3.2 POST /loans (peminjaman pertama) — 201 Created

```bash
curl -i -X POST http://localhost:3000/loans \
  -H "Content-Type: application/json" \
  -d '{"bookId":1,"memberId":1}'
```

```json
{ "id": 1, "bookId": 1, "memberId": 1, "loanDate": "2026-12-13T15:05:21.093Z", "returnDate": null }
```

`returnDate` bernilai `null` menandakan peminjaman **aktif**. Efek sampingnya: stok buku #1 berkurang
3 → 2 (diverifikasi pada 5.1 dan 5.3).

> **Untuk tiga permintaan yang sama** (3.2, 3.6, 3.7) jalankan perintahnya tiga kali, atau ganti `bookId`
> tiap kali (mis. buku #1, #2, lalu #1 lagi) bila ingin meminjam buku yang berbeda.

### 3.3 POST /loans (buku tidak terdaftar) — 404 Not Found

```bash
curl -i -X POST http://localhost:3000/loans \
  -H "Content-Type: application/json" \
  -d '{"bookId":99,"memberId":1}'
```

```json
{ "message": "Buku dengan id #99 tidak ditemukan", "error": "Not Found", "statusCode": 404 }
```

**Propagasi exception lintas modul.** `LoansService` tidak memeriksa keberadaan buku sendiri; ia memanggil
`BooksService.findOne()`, dan `NotFoundException` dari modul `books` merambat ke lapisan HTTP tanpa
penanganan tambahan.

### 3.4 POST /loans (anggota tidak terdaftar) — 404 Not Found

```bash
curl -i -X POST http://localhost:3000/loans \
  -H "Content-Type: application/json" \
  -d '{"bookId":1,"memberId":99}'
```

```json
{ "message": "Anggota dengan id #99 tidak ditemukan", "error": "Not Found", "statusCode": 404 }
```

Kali ini exception berasal dari `MembersService`.

### 3.5 POST /loans (stok habis) — 400 Bad Request

```bash
curl -i -X POST http://localhost:3000/loans \
  -H "Content-Type: application/json" \
  -d '{"bookId":3,"memberId":2}'
```

```json
{ "message": "Stok buku \"Refactoring\" habis, peminjaman tidak dapat diproses", "error": "Bad Request", "statusCode": 400 }
```

Buku #3 sengaja berstok 0 pada data seed. Pesan ini dilempar di `LoansService` (stok **sejak awal** nol).

### 3.6 POST /loans (peminjaman kedua) — 201 Created

```bash
curl -i -X POST http://localhost:3000/loans \
  -H "Content-Type: application/json" \
  -d '{"bookId":1,"memberId":1}'
```

```json
{ "id": 2, "bookId": 1, "memberId": 1, "loanDate": "2026-12-13T15:05:21.138Z", "returnDate": null }
```

Stok buku #1: 2 → 1.

### 3.7 POST /loans (peminjaman ketiga) — 201 Created

```bash
curl -i -X POST http://localhost:3000/loans \
  -H "Content-Type: application/json" \
  -d '{"bookId":1,"memberId":1}'
```

```json
{ "id": 3, "bookId": 1, "memberId": 1, "loanDate": "2026-12-13T15:05:21.155Z", "returnDate": null }
```

Stok buku #1: 1 → 0. Anggota #1 kini punya **3** peminjaman aktif — tepat di batas maksimal.

### 3.8 POST /loans (peminjaman keempat) — 400 Bad Request

```bash
curl -i -X POST http://localhost:3000/loans \
  -H "Content-Type: application/json" \
  -d '{"bookId":1,"memberId":1}'
```

```json
{ "message": "Anggota \"Budi Santoso\" (id #1) telah mencapai batas maksimal 3 peminjaman aktif", "error": "Bad Request", "statusCode": 400 }
```

**Fitur nilai plus (c).** Penolakan terjadi **sebelum** `decreaseStock()` dipanggil, sehingga penolakan
bersifat atomik — tidak ada efek samping yang tertinggal. Buktikan lewat 5.1 (stok tetap 0).

### 3.9 GET /loans/member/1/active — 200 OK

```bash
curl -i http://localhost:3000/loans/member/1/active
```

```json
[
  { "id": 1, "bookId": 1, "memberId": 1, "loanDate": "2026-12-13T15:05:21.093Z", "returnDate": null },
  { "id": 2, "bookId": 1, "memberId": 1, "loanDate": "2026-12-13T15:05:21.138Z", "returnDate": null },
  { "id": 3, "bookId": 1, "memberId": 1, "loanDate": "2026-12-13T15:05:21.155Z", "returnDate": null }
]
```

**Fitur nilai plus (b).** "Aktif" didefinisikan sebagai `returnDate === null` — definisi yang **sama
persis** dengan yang dipakai pada pengecekan kuota 3.8.

### 3.10 GET /loans/1 — 200 OK

```bash
curl -i http://localhost:3000/loans/1
```

```json
{ "id": 1, "bookId": 1, "memberId": 1, "loanDate": "2026-12-13T15:05:21.093Z", "returnDate": null }
```

### 3.11 GET /loans/999 — 404 Not Found

```bash
curl -i http://localhost:3000/loans/999
```

```json
{ "message": "Peminjaman dengan id #999 tidak ditemukan", "error": "Not Found", "statusCode": 404 }
```

### 3.12 PATCH /loans/1/return — 200 OK

```bash
curl -i -X PATCH http://localhost:3000/loans/1/return
```

```json
{ "id": 1, "bookId": 1, "memberId": 1, "loanDate": "2026-12-13T15:05:21.093Z", "returnDate": "2026-12-13T15:05:21.217Z" }
```

**Fitur nilai plus (a).** `returnDate` otomatis terisi, dan stok dipulihkan melalui
`BooksService.increaseStock()`: buku #1 kembali 0 → 1 (diverifikasi pada 5.3).

### 3.13 PATCH /loans/1/return (pengembalian ganda) — 400 Bad Request

```bash
curl -i -X PATCH http://localhost:3000/loans/1/return
```

```json
{ "message": "Peminjaman #1 sudah dikembalikan pada 2026-12-13T15:05:21.217Z", "error": "Bad Request", "statusCode": 400 }
```

*Idempotency guard*: tanpa pemeriksaan `returnDate !== null`, setiap pemanggilan ulang akan menambah stok
satu unit secara keliru.

### 3.14 PATCH /loans/999/return — 404 Not Found

```bash
curl -i -X PATCH http://localhost:3000/loans/999/return
```

```json
{ "message": "Peminjaman dengan id #999 tidak ditemukan", "error": "Not Found", "statusCode": 404 }
```

### 3.15 GET /loans/member/1/active (ulang setelah pengembalian) — 200 OK

```bash
curl -i http://localhost:3000/loans/member/1/active
```

```json
[
  { "id": 2, "bookId": 1, "memberId": 1, "loanDate": "2026-12-13T15:05:21.138Z", "returnDate": null },
  { "id": 3, "bookId": 1, "memberId": 1, "loanDate": "2026-12-13T15:05:21.155Z", "returnDate": null }
]
```

Peminjaman #1 hilang dari daftar karena `returnDate` sudah terisi. Kuota terbuka kembali: anggota #1 boleh
meminjam satu buku lagi.

---

## 4. Format respons mentah (`curl -i`)

Contoh keluaran apa adanya di terminal, termasuk header, untuk melengkapi lampiran:

```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: *
Content-Type: application/json; charset=utf-8
Content-Length: 85
ETag: W/"55-PGuTDPYuJ2E+DhNd75/WTdo4AF0"
Date: Sun, 13 Dec 2026 15:04:03 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"message":"Buku dengan id #99 tidak ditemukan","error":"Not Found","statusCode":404}
```

```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: *
Content-Type: application/json; charset=utf-8
Content-Length: 99
ETag: W/"63-fbYqGzam3W3FhpKYGVugOXQk+/M"
Date: Sun, 13 Dec 2026 15:04:18 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"message":"Validation failed (numeric string is expected)","error":"Bad Request","statusCode":400}
```

`Access-Control-Allow-Origin: *` muncul karena `app.enableCors()` pada `main.ts`.

---

## 5. Verifikasi efek samping (state)

Status HTTP saja belum cukup: aturan stok dan kuota hanya terbukti bila **state** ikut diperiksa.

### 5.1 Cek stok buku #1 setelah 3.8 — 200 OK

```bash
curl -i http://localhost:3000/books/1
```

```json
{ "id": 1, "title": "Clean Code", "author": "Robert C. Martin", "isbn": "978-0132350884", "stock": 0 }
```

Stok **tetap 0** setelah peminjaman keempat ditolak → penolakan tidak mengubah data.

### 5.2 Riwayat seluruh peminjaman anggota #1 — 200 OK

```bash
curl -i http://localhost:3000/loans/member/1
```

```json
[
  { "id": 1, "bookId": 1, "memberId": 1, "loanDate": "2026-12-13T15:05:21.093Z", "returnDate": "2026-12-13T15:05:21.217Z" },
  { "id": 2, "bookId": 1, "memberId": 1, "loanDate": "2026-12-13T15:05:21.138Z", "returnDate": null },
  { "id": 3, "bookId": 1, "memberId": 1, "loanDate": "2026-12-13T15:05:21.155Z", "returnDate": null }
]
```

Berbeda dari 3.15: endpoint ini menampilkan **seluruh** transaksi (aktif **dan** selesai).

### 5.3 Cek stok buku #1 sesudah pengembalian 3.12 — 200 OK

```bash
curl -i http://localhost:3000/books/1
```

```json
{ "id": 1, "title": "Clean Code", "author": "Robert C. Martin", "isbn": "978-0132350884", "stock": 1 }
```

Stok 0 → 1 membuktikan `increaseStock()` benar-benar dipanggil saat pengembalian.

---

## 6. Ringkasan cakupan status code

| Status | Arti | Contoh kasus | Nomor pengujian |
|:---:|:---|:---|:---|
| 200 | OK | GET, PATCH, DELETE berhasil | 1.1, 1.2, 1.9, 1.11, 2.1, 2.2, 3.1, 3.9–3.12, 3.15, 5.1–5.3 |
| 201 | Created | POST `/books`, POST `/members`, POST `/loans` | 1.5, 2.4, 3.2, 3.6, 3.7 |
| 400 | Bad Request | validasi DTO, `ParseIntPipe`, stok habis, kuota 3, pengembalian ganda | 1.4, 1.6–1.8, 2.5–2.7, 3.5, 3.8, 3.13 |
| 404 | Not Found | buku / anggota / peminjaman tidak ditemukan | 1.3, 1.10, 2.3, 3.3, 3.4, 3.11, 3.14 |

Aplikasi ini tidak memakai autentikasi, sehingga tidak ada skenario 401/403.

---

## 7. Pemetaan ke tangkapan layar (BAB IV)

Jalankan perintah pada kolom kanan, lalu *screenshot* terminal/Postman untuk menggantikan kotak slot gambar.

| Gambar | Perlu dibuktikan | Perintah yang dijalankan |
|:---:|:---|:---|
| 14 | Server berhasil dijalankan | `npm run start:dev` (log "Nest application successfully started") |
| 15 | Respons sukses GET /books | 1.1 |
| 16 | Respons gagal GET /books/:id (404) | 1.3 |
| 17 | Validasi parameter (400, `ParseIntPipe`) | 1.4 |
| 18 | Validasi body DTO (400) | 1.6 |
| 19 | Respons sukses POST /loans (201) | 3.2 |
| 20 | Propagasi 404 saat POST /loans | 3.3 |
| 21 | Stok habis (400) | 3.5 |
| 22 | Batas 3 peminjaman aktif (400) + stok tidak berubah | 3.8 lalu 5.1 |
| 23 | Pengembalian buku (200) + stok naik | 3.12 lalu 5.3 |
| 24 | Daftar peminjaman aktif per anggota | 3.9 lalu 3.15 |
| 25 | Log aplikasi sebagai audit trail | Pantau console server saat menjalankan 3.8 dan 3.12 |
| 26 | Riwayat git | `git log --oneline --graph --decorate --all` |

Contoh log yang muncul di console server saat skenario di atas dijalankan:

```text
[Nest] 1872  - 13/12/2026, 9:36:58 PM     LOG [LoansService] Peminjaman #1 dibuat: buku "Clean Code" oleh "Budi Santoso"
[Nest] 1872  - 13/12/2026, 9:36:58 PM    WARN [LoansService] Ditolak: anggota #1 "Budi Santoso" sudah memiliki 3 peminjaman aktif
[Nest] 1872  - 13/12/2026, 9:36:58 PM     LOG [BooksService] Stok buku #1 "Clean Code" berkurang 1 -> sisa 2
[Nest] 1872  - 13/12/2026, 9:36:58 PM     LOG [LoansService] Peminjaman #1 dikembalikan; stok buku #1 kini 1
```

---

## 8. Mereset data

Data in-memory hilang saat server dihentikan, sehingga cara tercepat kembali ke kondisi seed adalah
me-restart server:

```bash
# Terminal 1: Ctrl + C, lalu
npm run start:dev
```

Skrip otomatis yang menjalankan seluruh skenario di atas (server baru, tanpa perlu restart manual)
tersedia pada scripts `run-bab4.mjs` → `test-pengujian-bab4.mjs` — lihat `PANDUAN-PENGUJIAN-BAB4.md`.

---

## 9. Menjalankan pengujian tanpa menyalin perintah

Bagian 1–5 berisi perintah `curl` untuk dijalankan manual di terminal. Untuk mempercepat pengambilan
tangkapan layar, seluruh 36 skenario tersebut juga tersedia dalam **satu skrip riset**:

```bash
node tes-curl.mjs            # daftar seluruh skenario
node tes-curl.mjs 3.8        # jalankan satu skenario (mis. uji batas kuota)
node tes-curl.mjs semua      # jalankan 36 skenario berurutan, cetak seperti `curl -i`
```

Keluaran skrip **menyerupai `curl -i`** — baris status, header, dan body — sehingga dapat langsung
di-*screenshot*:

```text
==============================================================================
3.8  POST /loans (peminjaman keempat - kuota)
------------------------------------------------------------------------------
curl.exe -i -X POST http://localhost:3000/loans -H "Content-Type: application/json" -d '{"bookId":1,"memberId":1}'
--- harapan: 400 | didapat: 400 | SESUAI ---
------------------------------------------------------------------------------
HTTP/1.1 400
X-Powered-By: Express
Access-Control-Allow-Origin: *
Content-Type: application/json; charset=utf-8
Content-Length: 134
ETag: W/"86-PWtCQgvilcvXgnX4vgxtdy7U0kY"
Date: Sun, 13 Dec 2026 15:19:03 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"message":"Anggota \"Budi Santoso\" (id #1) telah mencapai batas maksimal 3 peminjaman aktif","error":"Bad Request","statusCode":400}
==============================================================================
```

Nomor skenario (`3.8`, `1.3`, `5.1`, …) sengaja disamakan dengan nomor bagian pada dokumen ini,
sehingga hasil *screenshot* dapat dirujuk langsung ke uraian teoretisnya.

> **Mengapa tidak sekadar menyalin perintah ke terminal?** Pada Windows PowerShell 5.1, body JSON
> yang ditulis di baris perintah rawan rusak: tanda kutip di dalam argumen `-d` dapat terlewat ke
> program lain sebelum sampai ke `curl.exe`, sehingga server menerima body seperti
> `{title:Buku A}` dan menjawab
> `"Expected property name or '}' in JSON at position 1 (line 1 column 2)"`.
> Perintah pada bagian 1–5 ditujukan untuk **bash / Git Bash / WSL** dan bekerja apa adanya di sana;
> di PowerShell, pemakaian skrip ini lebih aman. Bila tetap ingin mengetik langsung, gunakan
> **Git Bash** (sudah terpasang bersama Git) atau jalankan `curl` dari menu **Run → Command Prompt**.
