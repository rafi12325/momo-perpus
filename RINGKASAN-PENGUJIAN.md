# Ringkasan Subbab (output pengujian per subbab)

Ringkasan ini dihasilkan oleh skrip pengujian proyek dan berguna sebagai daftar bukti cepat:
setiap baris menampilkan status HTTP yang diharapkan beserta kondisi akhir data.

## 4.2 Pengujian Endpoint Buku

```text
# 1  GET /books                          -> 200, 3 buku
# 2  GET /books/1                        -> 200
# 3  GET /books/99                       -> 404
# 4  GET /books/abc                      -> 400 (ParseIntPipe)
# 5  POST /books (valid)                 -> 201, id #4
# 6  POST /books (stock negatif)         -> 400
# 8  POST /books (ISBN duplikat)         -> 400
# 9  PATCH /books/2                      -> 200, stok 2 -> 7
# 10 PATCH /books/99                     -> 404
# 11 DELETE /books/4                     -> 200
```

## 4.3 Pengujian Endpoint Anggota

```text
# 12a GET /members                       -> 200, 3 anggota
# 12b POST /members (valid)              -> 201, id #4
# 12c GET /members/99                    -> 404
# 12d POST /members (email tidak valid)  -> 400
# 12e POST /members (email duplikat)     -> 400
# 12f POST /members (memberType salah)   -> 400
```

## 4.4 Pengujian Endpoint Peminjaman

```text
# 13 POST /loans (valid)                 -> 201, stok buku #1: 3 -> 2
# 14 POST /loans (buku tidak ada)        -> 404
# 15 POST /loans (anggota tidak ada)     -> 404
# 16 POST /loans (stok habis, buku #3)   -> 400
# 17a-c 3 peminjaman aktif              -> 201, stok buku #1: 2 -> 0
# 17d POST /loans (keempat)              -> 400, stok tetap 0
# 18 GET /loans/member/1/active          -> 200 (3 transaksi)
# 19 PATCH /loans/1/return               -> 200, stok buku #1: 0 -> 1
# 20 PATCH /loans/1/return (lagi)        -> 400, stok tetap 1
# 21 PATCH /loans/999/return             -> 404
# 22 GET /loans/member/1/active (ulang)  -> 200 (2 transaksi)
```

## 4.5 Kesimpulan Pengujian

| Aspek | Hasil |
|:---|:---|
| Skenario Tabel 9 | ✅ 21/21 sesuai |
| Skenario pendukung | ✅ 4/4 sesuai |
| Pengujian ulang tanpa restart server | ⚠️ 14/25 — membuktikan kebutuhan *fresh start* |
| `npm run test` (unit test) | ✅ 24/24 |
| `npm run test:e2e` | ✅ 7/7 |
| `npx tsc --noEmit` | ✅ tanpa error |
