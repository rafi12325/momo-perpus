// Jalankan server baru (port 3100), jalankan skrip skenario, lalu tutup server.
import { spawn, spawnSync } from 'node:child_process';
import process from 'node:process';

const PORT = process.env.BAB4_PORT ?? '3100';
const BASE = `http://localhost:${PORT}`;
const MAKS_TUNGGU_MS = 60_000;

const opsi = { stdio: 'inherit', shell: process.platform === 'win32' };

async function tungguSiap() {
  const batas = Date.now() + MAKS_TUNGGU_MS;
  while (Date.now() < batas) {
    try {
      const res = await fetch(`${BASE}/books`);
      if (res.ok) return true;
    } catch {
      // server belum siap
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

function tungguSelesai(anak) {
  return new Promise((resolve) => anak.on('exit', (kode) => resolve(kode ?? 1)));
}

async function main() {
  console.log('[bab4] build proyek (nest build) ...');
  const kodeBuild = await tungguSelesai(spawn('npx', ['nest', 'build'], opsi));
  if (kodeBuild !== 0) {
    console.error('[bab4] build gagal, pengujian dibatalkan.');
    process.exit(1);
  }

  console.log(`[bab4] menjalankan server baru di port ${PORT} ...`);
  const server = spawn(process.execPath, ['dist/main.js'], {
    ...opsi,
    env: { ...process.env, PORT },
  });

  const siap = await tungguSiap();
  if (!siap) {
    console.error(`[bab4] server tidak siap dalam ${MAKS_TUNGGU_MS / 1000} detik.`);
    server.kill();
    process.exit(1);
  }

  console.log(`[bab4] server siap di ${BASE}, menjalankan skenario ...\n`);
  const kode = await tungguSelesai(spawn(process.execPath, ['test-pengujian-bab4.mjs'], opsi));

  server.kill();
  await tungguSelesai(server);

  console.log(`\n[bab4] selesai dengan exit code ${kode} (0 = semua skenario lulus).`);
  process.exit(kode);
}

void main();
