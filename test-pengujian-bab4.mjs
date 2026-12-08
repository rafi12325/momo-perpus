// SCRIPT PENGUJIAN BAB IV — Pertemuan 7 (Pengujian sistem perpustakaan digital)
//
// Menjalankan 25 skenario (21 skenario Tabel 9 + 4 skenario pendukung) secara berurutan dan mencetak bukti
// per skenario: status HTTP, body ringkas, serta perubahan state (stok buku / jumlah peminjaman aktif).
//
// Pemakaian:
//   1. Terminal 1 : npm run start:dev        (tunggu "Nest application successfully started")
//   2. Terminal 2 : node test-pengujian-bab4.mjs
//
// Server harus baru dijalankan (data in-memory kembali ke seed). Opsi: BASE_URL=http://localhost:3100.
// Untuk pengujian satu tombol (server baru otomatis): npm run test:bab4

const BASE = (process.env.BASE_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
const MAX_LOAN = Number(process.env.MAX_LOAN ?? 400);

let lulus = 0;
let gagal = 0;

function judul(teks) {
  console.log(`\n${'='.repeat(78)}\n${teks}\n${'='.repeat(78)}`);
}

async function minta(method, path, body) {
  const opsi = { method, headers: {} };
  if (body) {
    opsi.headers['Content-Type'] = 'application/json';
    opsi.body = JSON.stringify(body);
  }
  const res = await fetch(BASE + path, opsi);
  const teks = await res.text();
  let data = null;
  try {
    data = teks ? JSON.parse(teks) : null;
  } catch {
    data = teks;
  }
  return { status: res.status, data };
}

function catat(nomor, nama, method, path, hasilUji) {
  const tanda = hasilUji.ok ? '✔' : '✖';
  console.log(`│ ${tanda} ${`#${nomor}`.padEnd(6)} ${nama.padEnd(30)} ${method.padEnd(6)} ${path}`);
  console.log(`│    ${hasilUji.status} — ${hasilUji.keterangan}`);
  if (hasilUji.ok) lulus += 1;
  else gagal += 1;
}

function ringkas(data) {
  if (Array.isArray(data)) return `${data.length} entri`;
  if (data && typeof data === 'object') {
    if (data.message) return JSON.stringify(data.message).slice(0, 110);
    return JSON.stringify(data).slice(0, 110);
  }
  return String(data);
}

async function utama() {
  judul(
    `PENGUJIAN SISTEM PERPUSTAKAAN DIGITAL\nBase URL: ${BASE}\nSkenario: 21 (Tabel 9) + 4 pendukung`,
  );

  let siap = false;
  const batas = Date.now() + MAX_LOAN * 1000;
  while (Date.now() < batas) {
    try {
      const res = await fetch(`${BASE}/books`);
      if (res.ok) {
        siap = true;
        break;
      }
    } catch {
      // server belum siap
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  if (!siap) {
    console.error(`[GAGAL] server tidak merespons di ${BASE}.`);
    console.error('Pastikan server sudah berjalan di http://localhost:3000 (npm run start:dev).');
    process.exit(1);
  }
  console.log('\n[OK] server merespons, pengujian dimulai.');

  // #1
  let r = await minta('GET', '/books');
  catat('#1', 'Daftar buku', 'GET', '/books', {
    ok: r.status === 200 && Array.isArray(r.data) && r.data.length === 3,
    status: r.status,
    keterangan: `200 OK — ${ringkas(r.data)} (seed lengkap)`,
  });

  // #2
  r = await minta('GET', '/books/1');
  catat('#2', 'Detail buku', 'GET', '/books/1', {
    ok: r.status === 200 && r.data?.id === 1,
    status: r.status,
    keterangan: `200 OK — "${r.data?.title}" stok ${r.data?.stock}`,
  });

  // #3
  r = await minta('GET', '/books/99');
  catat('#3', 'Buku tidak ditemukan', 'GET', '/books/99', {
    ok: r.status === 404,
    status: r.status,
    keterangan: `404 Not Found — ${ringkas(r.data)}`,
  });

  // #4
  r = await minta('GET', '/books/abc');
  catat('#4', 'Parameter bukan angka', 'GET', '/books/abc', {
    ok: r.status === 400,
    status: r.status,
    keterangan: `400 Bad Request — ${ringkas(r.data)}`,
  });

  // #5
  r = await minta('POST', '/books', {
    title: 'The Pragmatic Programmer',
    author: 'Andrew Hunt',
    isbn: '978-0201616224',
    stock: 2,
  });
  catat('#5', 'Tambah buku (valid)', 'POST', '/books', {
    ok: r.status === 201 && r.data?.id === 4,
    status: r.status,
    keterangan: `201 Created — buku #${r.data?.id} "${r.data?.title}"`,
  });

  // #6
  r = await minta('POST', '/books', {
    title: 'Buku Uji',
    author: 'Penulis',
    isbn: '978-0000000099',
    stock: -5,
  });
  catat('#6', 'Stok negatif', 'POST', '/books', {
    ok: r.status === 400,
    status: r.status,
    keterangan: `400 Bad Request — ${ringkas(r.data)}`,
  });

  // #7
  r = await minta('POST', '/books', { title: '', author: '', isbn: '', stock: 1 });
  catat('#7', 'Field kosong', 'POST', '/books', {
    ok: r.status === 400,
    status: r.status,
    keterangan: `400 Bad Request — ${ringkas(r.data)}`,
  });

  // #8
  r = await minta('POST', '/books', {
    title: 'Clean Code Duplikat',
    author: 'Robert C. Martin',
    isbn: '978-0132350884',
    stock: 1,
  });
  catat('#8', 'ISBN duplikat', 'POST', '/books', {
    ok: r.status === 400,
    status: r.status,
    keterangan: `400 Bad Request — ${ringkas(r.data)}`,
  });

  // #9
  const stok9 = (await minta('GET', '/books/2')).data?.stock;
  r = await minta('PATCH', '/books/2', { stock: 7 });
  catat('#9', 'Ubah stok buku', 'PATCH', '/books/2', {
    ok: r.status === 200 && r.data?.stock === 7,
    status: r.status,
    keterangan: `200 OK — stok buku #2: ${stok9} -> ${r.data?.stock}`,
  });

  // #10
  r = await minta('PATCH', '/books/99', { stock: 1 });
  catat('#10', 'Ubah buku tidak ada', 'PATCH', '/books/99', {
    ok: r.status === 404,
    status: r.status,
    keterangan: `404 Not Found — ${ringkas(r.data)}`,
  });

  // #11
  r = await minta('DELETE', '/books/4');
  const daftar11 = await minta('GET', '/books');
  catat('#11', 'Hapus buku', 'DELETE', '/books/4', {
    ok: r.status === 200 && r.data?.deleted === true && daftar11.data?.length === 3,
    status: r.status,
    keterangan: `200 OK — ${ringkas(r.data)}, daftar buku kembali ${ringkas(daftar11.data)}`,
  });

  // #12
  r = await minta('GET', '/members');
  catat('#12', 'Daftar anggota', 'GET', '/members', {
    ok: r.status === 200 && Array.isArray(r.data) && r.data.length === 3,
    status: r.status,
    keterangan: `200 OK — ${ringkas(r.data)}`,
  });

  // #12a
  r = await minta('POST', '/members', {
    name: 'Dewi Lestari',
    email: 'dewi.lestari@example.com',
    memberType: 'MAHASISWA',
  });
  catat('#12a', 'Tambah anggota (valid)', 'POST', '/members', {
    ok: r.status === 201,
    status: r.status,
    keterangan: `201 Created — anggota #${r.data?.id} "${r.data?.name}"`,
  });

  // #12b
  r = await minta('POST', '/members', {
    name: 'Email Salah',
    email: 'bukan-email',
    memberType: 'UMUM',
  });
  catat('#12b', 'Email tidak valid', 'POST', '/members', {
    ok: r.status === 400,
    status: r.status,
    keterangan: `400 Bad Request — ${ringkas(r.data)}`,
  });

  // #12c
  r = await minta('POST', '/members', {
    name: 'Dewi Lain',
    email: 'dewi.lestari@example.com',
    memberType: 'UMUM',
  });
  catat('#12c', 'Email duplikat', 'POST', '/members', {
    ok: r.status === 400,
    status: r.status,
    keterangan: `400 Bad Request — ${ringkas(r.data)}`,
  });

  // #13
  r = await minta('POST', '/loans', { bookId: 1, memberId: 1 });
  const stok13 = (await minta('GET', '/books/1')).data?.stock;
  catat('#13', 'Pinjam valid', 'POST', '/loans', {
    ok: r.status === 201 && r.data?.returnDate === null && stok13 === 2,
    status: r.status,
    keterangan: `201 Created — returnDate null, stok buku #1: 3 -> ${stok13}`,
  });

  // #14
  r = await minta('POST', '/loans', { bookId: 99, memberId: 1 });
  catat('#14', 'Buku tidak ada', 'POST', '/loans', {
    ok: r.status === 404,
    status: r.status,
    keterangan: `404 Not Found — ${ringkas(r.data)}`,
  });

  // #15
  r = await minta('POST', '/loans', { bookId: 1, memberId: 99 });
  catat('#15', 'Anggota tidak ada', 'POST', '/loans', {
    ok: r.status === 404,
    status: r.status,
    keterangan: `404 Not Found — ${ringkas(r.data)}`,
  });

  // #16
  const stok16 = (await minta('GET', '/books/3')).data?.stock;
  r = await minta('POST', '/loans', { bookId: 3, memberId: 2 });
  catat('#16', 'Stok habis', 'POST', '/loans', {
    ok: r.status === 400 && stok16 === 0,
    status: r.status,
    keterangan: `400 Bad Request — ${ringkas(r.data)}`,
  });

  // #17b — peminjaman ke-2 dan ke-3
  const dua = await minta('POST', '/loans', { bookId: 1, memberId: 1 });
  const tiga = await minta('POST', '/loans', { bookId: 1, memberId: 1 });
  const stok17b = (await minta('GET', '/books/1')).data?.stock;
  catat('#17b', 'Pinjam ke-2 dan ke-3', 'POST', '/loans', {
    ok: dua.status === 201 && tiga.status === 201 && stok17b === 0,
    status: `${dua.status}, ${tiga.status}`,
    keterangan: `201 Created ×2 — stok buku #1: 2 -> 1 -> ${stok17b}`,
  });

  // #17c — peminjaman ke-4
  r = await minta('POST', '/loans', { bookId: 1, memberId: 1 });
  const stok17c = (await minta('GET', '/books/1')).data?.stock;
  catat('#17c', 'Pinjam ke-4 (ditolak)', 'POST', '/loans', {
    ok: r.status === 400 && stok17c === 0,
    status: r.status,
    keterangan: `400 — ditolak sebelum stok dikurangi (stok tetap ${stok17c})`,
  });

  // #18
  r = await minta('GET', '/loans/member/1/active');
  catat('#18', 'Peminjaman aktif', 'GET', '/loans/member/1/active', {
    ok: r.status === 200 && Array.isArray(r.data) && r.data.length === 3,
    status: r.status,
    keterangan: `200 OK — ${ringkas(r.data)} aktif (batas maksimal 3)`,
  });

  // #19
  r = await minta('PATCH', '/loans/1/return');
  const stok19 = (await minta('GET', '/books/1')).data?.stock;
  catat('#19', 'Pengembalian', 'PATCH', '/loans/1/return', {
    ok: r.status === 200 && r.data?.returnDate !== null && stok19 === 1,
    status: r.status,
    keterangan: `200 OK — returnDate terisi, stok buku #1: 0 -> ${stok19}`,
  });

  // #20
  r = await minta('PATCH', '/loans/1/return');
  const stok20 = (await minta('GET', '/books/1')).data?.stock;
  catat('#20', 'Pengembalian ganda', 'PATCH', '/loans/1/return', {
    ok: r.status === 400 && stok20 === 1,
    status: r.status,
    keterangan: `400 Bad Request — ${ringkas(r.data)} (stok tetap ${stok20})`,
  });

  // #21
  r = await minta('PATCH', '/loans/999/return');
  catat('#21', 'Kembalikan tidak ada', 'PATCH', '/loans/999/return', {
    ok: r.status === 404,
    status: r.status,
    keterangan: `404 Not Found — ${ringkas(r.data)}`,
  });

  // #22
  r = await minta('GET', '/loans/member/1/active');
  catat('#22', 'Aktif setelah kembali', 'GET', '/loans/member/1/active', {
    ok: r.status === 200 && Array.isArray(r.data) && r.data.length === 2,
    status: r.status,
    keterangan: `200 OK — ${ringkas(r.data)} (peminjaman #1 hilang)`,
  });

  // #23
  r = await minta('GET', '/loans/member/1');
  catat('#23', 'Riwayat peminjaman', 'GET', '/loans/member/1', {
    ok: r.status === 200 && Array.isArray(r.data) && r.data.length === 3,
    status: r.status,
    keterangan: `200 OK — ${ringkas(r.data)} termasuk yang sudah kembali`,
  });

  // #24
  r = await minta('GET', '/loans/999');
  catat('#24', 'Peminjaman tidak ada', 'GET', '/loans/999', {
    ok: r.status === 404,
    status: r.status,
    keterangan: `404 Not Found — ${ringkas(r.data)}`,
  });

  // #25
  r = await minta('DELETE', '/members/4');
  catat('#25', 'Hapus anggota', 'DELETE', '/members/4', {
    ok: r.status === 200 && r.data?.deleted === true,
    status: r.status,
    keterangan: `200 OK — ${ringkas(r.data)}`,
  });

  const total = lulus + gagal;
  judul(
    `RINGKASAN: ${lulus}/${total} skenario LULUS${gagal > 0 ? `, ${gagal} GAGAL` : ''}\n` +
      'Tangkapan layar siap diambil dari keluaran di atas;\n' +
      'nomor skenario sama dengan Tabel 9 (lihat PANDUAN-PENGUJIAN-BAB4.md).',
  );

  process.exit(gagal === 0 ? 0 : 1);
}

utama().catch((err) => {
  console.error(`\n[GAGAL] ${err?.message ?? err}`);
  console.error('Pastikan server sudah berjalan di http://localhost:3000 (npm run start:dev).');
  process.exit(1);
});
