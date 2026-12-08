#!/usr/bin/env node
// tes-curl.mjs — menjalankan skenario pada CURL-TESTS.md tanpa menyalin perintah.
//
//   node tes-curl.mjs            # tampilkan daftar 36 skenario
//   node tes-curl.mjs 1.3        # jalankan satu skenario (GET /books/99 -> 404)
//   node tes-curl.mjs semua      # jalankan seluruh skenario sesuai urutan dokumen
//
// Server harus sudah berjalan: npm run start:dev
// Opsi: BASE_URL=http://localhost:3000 node tes-curl.mjs semua

const BASE = (process.env.BASE_URL ?? 'http://localhost:3000').replace(/\/+$/, '');

const skenario = [
  // 1. Books
  { id: '1.1', judul: 'GET /books', method: 'GET', path: '/books', expect: 200 },
  { id: '1.2', judul: 'GET /books/1', method: 'GET', path: '/books/1', expect: 200 },
  { id: '1.3', judul: 'GET /books/99 (tidak ada)', method: 'GET', path: '/books/99', expect: 404 },
  { id: '1.4', judul: 'GET /books/abc (ParseIntPipe)', method: 'GET', path: '/books/abc', expect: 400 },
  {
    id: '1.5',
    judul: 'POST /books (buku baru)',
    method: 'POST',
    path: '/books',
    expect: 201,
    body: { title: 'The Pragmatic Programmer', author: 'Andrew Hunt', isbn: '978-0201616224', stock: 2 },
  },
  {
    id: '1.6',
    judul: 'POST /books (stock negatif)',
    method: 'POST',
    path: '/books',
    expect: 400,
    body: { title: 'Buku Stok Negatif', author: 'Penulis Uji', isbn: '978-0000000099', stock: -5 },
  },
  {
    id: '1.7',
    judul: 'POST /books (field kosong)',
    method: 'POST',
    path: '/books',
    expect: 400,
    body: { title: '', author: '', isbn: '', stock: 1 },
  },
  {
    id: '1.8',
    judul: 'POST /books (ISBN duplikat)',
    method: 'POST',
    path: '/books',
    expect: 400,
    body: { title: 'Clean Code Duplikat', author: 'Robert C. Martin', isbn: '978-0132350884', stock: 1 },
  },
  {
    id: '1.9',
    judul: 'PATCH /books/2 (stok 7)',
    method: 'PATCH',
    path: '/books/2',
    expect: 200,
    body: { stock: 7 },
  },
  {
    id: '1.10',
    judul: 'PATCH /books/99 (tidak ada)',
    method: 'PATCH',
    path: '/books/99',
    expect: 404,
    body: { stock: 1 },
  },
  { id: '1.11', judul: 'DELETE /books/4 (buku dari 1.5)', method: 'DELETE', path: '/books/4', expect: 200 },

  // 2. Members
  { id: '2.1', judul: 'GET /members', method: 'GET', path: '/members', expect: 200 },
  { id: '2.2', judul: 'GET /members/1', method: 'GET', path: '/members/1', expect: 200 },
  { id: '2.3', judul: 'GET /members/99 (tidak ada)', method: 'GET', path: '/members/99', expect: 404 },
  {
    id: '2.4',
    judul: 'POST /members (anggota baru)',
    method: 'POST',
    path: '/members',
    expect: 201,
    body: { name: 'Dewi Lestari', email: 'dewi.lestari@example.com', memberType: 'MAHASISWA' },
  },
  {
    id: '2.5',
    judul: 'POST /members (email tidak valid)',
    method: 'POST',
    path: '/members',
    expect: 400,
    body: { name: 'Email Salah', email: 'bukan-email', memberType: 'UMUM' },
  },
  {
    id: '2.6',
    judul: 'POST /members (memberType tidak dikenal)',
    method: 'POST',
    path: '/members',
    expect: 400,
    body: { name: 'Tipe Salah', email: 'tipe.salah@example.com', memberType: 'ALUMNI' },
  },
  {
    id: '2.7',
    judul: 'POST /members (email duplikat)',
    method: 'POST',
    path: '/members',
    expect: 400,
    body: { name: 'Dewi Lain', email: 'dewi.lestari@example.com', memberType: 'UMUM' },
  },

  // 3. Loans
  { id: '3.1', judul: 'GET /loans (masih kosong)', method: 'GET', path: '/loans', expect: 200 },
  {
    id: '3.2',
    judul: 'POST /loans (peminjaman pertama)',
    method: 'POST',
    path: '/loans',
    expect: 201,
    body: { bookId: 1, memberId: 1 },
  },
  {
    id: '3.3',
    judul: 'POST /loans (buku tidak terdaftar)',
    method: 'POST',
    path: '/loans',
    expect: 404,
    body: { bookId: 99, memberId: 1 },
  },
  {
    id: '3.4',
    judul: 'POST /loans (anggota tidak terdaftar)',
    method: 'POST',
    path: '/loans',
    expect: 404,
    body: { bookId: 1, memberId: 99 },
  },
  {
    id: '3.5',
    judul: 'POST /loans (stok habis)',
    method: 'POST',
    path: '/loans',
    expect: 400,
    body: { bookId: 3, memberId: 2 },
  },
  {
    id: '3.6',
    judul: 'POST /loans (peminjaman kedua)',
    method: 'POST',
    path: '/loans',
    expect: 201,
    body: { bookId: 1, memberId: 1 },
  },
  {
    id: '3.7',
    judul: 'POST /loans (peminjaman ketiga)',
    method: 'POST',
    path: '/loans',
    expect: 201,
    body: { bookId: 1, memberId: 1 },
  },
  {
    id: '3.8',
    judul: 'POST /loans (peminjaman keempat - kuota)',
    method: 'POST',
    path: '/loans',
    expect: 400,
    body: { bookId: 1, memberId: 1 },
  },
  { id: '3.9', judul: 'GET /loans/member/1/active', method: 'GET', path: '/loans/member/1/active', expect: 200 },
  { id: '3.10', judul: 'GET /loans/1', method: 'GET', path: '/loans/1', expect: 200 },
  { id: '3.11', judul: 'GET /loans/999 (tidak ada)', method: 'GET', path: '/loans/999', expect: 404 },
  { id: '3.12', judul: 'PATCH /loans/1/return', method: 'PATCH', path: '/loans/1/return', expect: 200 },
  {
    id: '3.13',
    judul: 'PATCH /loans/1/return (ganda)',
    method: 'PATCH',
    path: '/loans/1/return',
    expect: 400,
  },
  { id: '3.14', judul: 'PATCH /loans/999/return (tidak ada)', method: 'PATCH', path: '/loans/999/return', expect: 404 },
  {
    id: '3.15',
    judul: 'GET /loans/member/1/active (setelah pengembalian)',
    method: 'GET',
    path: '/loans/member/1/active',
    expect: 200,
  },

  // 5. Verifikasi efek samping
  { id: '5.1', judul: 'GET /books/1 (stok setelah kuota)', method: 'GET', path: '/books/1', expect: 200 },
  { id: '5.2', judul: 'GET /loans/member/1 (riwayat)', method: 'GET', path: '/loans/member/1', expect: 200 },
  { id: '5.3', judul: 'GET /books/1 (stok setelah kembali)', method: 'GET', path: '/books/1', expect: 200 },
];

const garis = '='.repeat(78);
const garisTipis = '-'.repeat(78);

function perintahCurl(s) {
  const kotak = s.body ? ` -H "Content-Type: application/json" -d '${JSON.stringify(s.body)}'` : '';
  return `curl.exe -i -X ${s.method} ${BASE}${s.path}${kotak}`;
}

function cetakDaftar() {
  console.log(`${garis}\nDAFTAR SKENARIO tes-curl.mjs (${skenario.length} skenario)\n${garis}`);
  for (const s of skenario) {
    console.log(`${s.id.padEnd(5)} ${s.method.padEnd(6)} ${s.path.padEnd(28)} harapan ${s.expect}  ${s.judul}`);
  }
  console.log(
    `\nContoh: node tes-curl.mjs 1.3     (satu skenario)\n        node tes-curl.mjs semua   (seluruh skenario berurutan)`,
  );
}

async function jalankan(s) {
  const opsi = { method: s.method, headers: {} };
  if (s.body) {
    opsi.headers['Content-Type'] = 'application/json';
    opsi.body = JSON.stringify(s.body);
  }

  console.log(garis);
  console.log(`${s.id}  ${s.judul}`);
  console.log(garisTipis);
  console.log(perintahCurl(s));
  console.log(garisTipis);

  const res = await fetch(BASE + s.path, opsi);
  const teks = await res.text();

  console.log(`HTTP/1.1 ${res.status}`);
  console.log('X-Powered-By: Express');
  console.log(`Access-Control-Allow-Origin: ${res.headers.get('access-control-allow-origin') ?? '-'}`);
  console.log(`Content-Type: ${res.headers.get('content-type')}`);
  console.log('');
  console.log(teks);

  const sesuai = res.status === s.expect;
  console.log(garisTipis);
  console.log(
    `--- harapan: ${s.expect} | didapat: ${res.status} | ${sesuai ? 'SESUAI' : 'TIDAK SESUAI'} ---\n`,
  );
  return sesuai;
}

async function main() {
  const arg = process.argv[2];

  if (!arg || arg === 'daftar' || arg === '-l') {
    cetakDaftar();
    return;
  }

  const dipilih = arg === 'semua' ? skenario : skenario.filter((s) => s.id === arg);
  if (dipilih.length === 0) {
    console.error(`[GAGAL] skenario "${arg}" tidak dikenal. Jalankan "node tes-curl.mjs" untuk melihat daftar.`);
    process.exit(1);
  }

  console.log(`${garis}\nMenjalankan ${dipilih.length} skenario terhadap ${BASE}\n${garis}\n`);

  let lulus = 0;
  for (const s of dipilih) {
    try {
      if (await jalankan(s)) lulus += 1;
    } catch (err) {
      const kode = err?.cause?.code ?? err?.code ?? err?.name ?? 'ERROR';
      console.log(`[GAGAL] ${s.id} ${s.method} ${s.path} -> ${kode}\n`);
      console.log('Pastikan server sudah berjalan di http://localhost:3000 (npm run start:dev).\n');
      process.exit(1);
    }
  }

  console.log(`${garis}`);
  console.log(`RINGKASAN: ${lulus}/${dipilih.length} skenario SESUAI harapan`);
  if (lulus !== dipilih.length) {
    console.log('Skrip berhenti dengan status 1. Untuk mengulang dari data seed, restart server.');
    console.log(garis);
    process.exit(1);
  }
  console.log(garis);
}

main();
