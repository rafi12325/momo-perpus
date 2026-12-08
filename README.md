# Perpustakaan Digital — Backend API (NestJS)

Backend Sistem Perpustakaan Digital menggunakan **NestJS** dengan pendekatan **Modular Monolith** dan penyimpanan **in-memory**.
Dibuat untuk praktikum **Backend Development — Pertemuan 7: Pengantar NestJS & Microservices**.

## Fitur

- **Books Module** — CRUD buku in-memory, validasi stok, `NotFoundException` / `BadRequestException`.
- **Members Module** — CRUD anggota in-memory, keunikan email.
- **Loans Module** — peminjaman dengan Dependency Injection ke `BooksService` dan `MembersService`.
- **Nilai plus:**
  - `PATCH /loans/:id/return` — pengembalian buku, stok bertambah otomatis, `returnDate` terisi.
  - `GET /loans/member/:memberId/active` — daftar peminjaman aktif per anggota.
  - Batas maksimal **3 peminjaman aktif** per anggota (400 bila terlampaui).
  - **Logger** NestJS pada setiap aksi penting di service.

## Menjalankan

```bash
npm install
npm run start:dev      # http://localhost:3000
npm test               # unit test
npm run test:e2e       # e2e test kontrak HTTP
npm run build          # build produksi
```

Log berikut menandakan seluruh modul berhasil dirakit oleh DI container:

```text
[Nest] ... LOG [NestApplication] Nest application successfully started +1ms
[Nest] ... LOG [Bootstrap] Perpustakaan Digital API berjalan di http://localhost:3000
```

## Pengujian BAB IV (otomatis)

```bash
npm run test:bab4
```

Menjalankan server baru pada port 3100, menguji **seluruh skenario Tabel 9** (21 skenario + 4 pendukung),
lalu menutup server otomatis. Output per skenario menampilkan status HTTP, isi body, dan bukti efek samping
(perubahan stok / jumlah peminjaman aktif).

Detail lengkap (mode manual dua terminal, opsi `BASE_URL`, perintah cURL per skenario, dan pemetaan ke
tangkapan layar): **[`PANDUAN-PENGUJIAN-BAB4.md`](PANDUAN-PENGUJIAN-BAB4.md)**.

## Pengujian manual (tanpa menyalin perintah)

```bash
node tes-curl.mjs            # daftar 36 skenario
node tes-curl.mjs 1.3        # satu skenario (GET /books/99 -> 404)
node tes-curl.mjs semua      # jalankan seluruh skenario sesuai urutan dokumen
```

Keluaran menyerupai `curl -i` (status, header, body JSON) dan menandai `SESUAI` / `TIDAK SESUAI`
terhadap status yang diharapkan. Dokumentasi tiap skenario, termasuk perintah `curl` dan respons
aslinya: **[`CURL-TESTS.md`](CURL-TESTS.md)**.

## Struktur

```text
src/
├── app.module.ts
├── main.ts
├── books/     (module, controller, service, dto, interfaces)
├── members/   (module, controller, service, dto, interfaces)
└── loans/     (module, controller, service, dto, interfaces)
```

## Data Seed (in-memory, reset setiap restart)

| Buku | id | Judul | Stok |
|:---|:---:|:---|:---:|
| | 1 | Clean Code | 3 |
| | 2 | Designing Data-Intensive Applications | 2 |
| | 3 | Refactoring | 0 (untuk uji stok habis) |

| Anggota | id | Nama | Jenis |
|:---|:---:|:---|:---|
| | 1 | Budi Santoso | MAHASISWA |
| | 2 | Siti Aminah | DOSEN |
| | 3 | Agus Prakoso | UMUM |

## Kontrak API

| Method | Endpoint | Body | Sukses | Gagal |
|:---|:---|:---|:---:|:---|
| GET | `/books` | — | 200 | — |
| GET | `/books/:id` | — | 200 | 400, 404 |
| POST | `/books` | `{ title, author, isbn, stock }` | 201 | 400 |
| PATCH | `/books/:id` | `{ title?, author?, isbn?, stock? }` | 200 | 400, 404 |
| DELETE | `/books/:id` | — | 200 | 404 |
| GET | `/members` | — | 200 | — |
| GET | `/members/:id` | — | 200 | 400, 404 |
| POST | `/members` | `{ name, email, memberType }` | 201 | 400 |
| PATCH | `/members/:id` | `{ name?, email?, memberType? }` | 200 | 400, 404 |
| DELETE | `/members/:id` | — | 200 | 404 |
| GET | `/loans` | — | 200 | — |
| GET | `/loans/:id` | — | 200 | 400, 404 |
| GET | `/loans/member/:memberId` | — | 200 | 400, 404 |
| GET | `/loans/member/:memberId/active` | — | 200 | 400, 404 |
| POST | `/loans` | `{ bookId, memberId }` | 201 | 400, 404 |
| PATCH | `/loans/:id/return` | — | 200 | 400, 404 |

`memberType` yang valid: `MAHASISWA`, `DOSEN`, `UMUM`.

## Contoh cURL

```bash
curl -X GET  http://localhost:3000/books
curl -X GET  http://localhost:3000/books/99                     # 404
curl -X GET  http://localhost:3000/books/abc                    # 400 (ParseIntPipe)

curl -X POST http://localhost:3000/books -H "Content-Type: application/json" `
  -d '{"title":"The Pragmatic Programmer","author":"Andrew Hunt","isbn":"978-0201616224","stock":2}'

curl -X POST http://localhost:3000/loans -H "Content-Type: application/json" `
  -d '{"bookId":1,"memberId":1}'                         # 201

curl -X POST http://localhost:3000/loans -H "Content-Type: application/json" `
  -d '{"bookId":3,"memberId":2}'                         # 400 stok habis

curl -X GET  http://localhost:3000/loans/member/1/active
curl -X PATCH http://localhost:3000/loans/1/return
```

> Di PowerShell, `curl` adalah alias `Invoke-WebRequest` — pakai `curl.exe`. Untuk perintah `POST`/`PATCH`
> yang mengirim body JSON, jalankan dari Git Bash atau lewat `node tes-curl.mjs` (lihat bagian setelah ini).
