// Jalankan server baru (port dari BAB4_PORT, default 3100), jalankan skrip skenario
// BAB IV, lalu tutup server. Pemakaian: npm run test:bab4
import { spawn } from 'node:child_process';
import process from 'node:process';

const PORT = process.env.BAB4_PORT ?? '3100';
const BASE = `http://localhost:${PORT}`;
const MAKS_TUNGGU_MS = 60_000;
const DI_WINDOWS = process.platform === 'win32';

// Semua proses memakai stdio 'inherit' supaya keluaran sampai ke terminal dan tidak ada pipe
// yang menahan proses induk (penting di Windows PowerShell).
const opsi = { stdio: 'inherit', env: process.env };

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
  return new Promise((resolve) => {
    // Kode negatif/hilang (mis. proses dihentikan di Windows) dianggap gagal, bukan "exit code -1".
    anak.on('exit', (kode) => resolve(typeof kode === 'number' && kode >= 0 ? kode : 1));
    anak.on('error', () => resolve(1));
  });
}

// Matikan proses beserta seluruh turunannya (di Windows kill() tidak menghentikan tree).
function hentikan(anak) {
  if (DI_WINDOWS) {
    spawn('taskkill', ['/pid', String(anak.pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    anak.kill('SIGTERM');
  }
}

function jalankan(perintah, args, tambahan = {}) {
  return tungguSelesai(spawn(perintah, args, { ...opsi, ...tambahan }));
}

async function main() {
  console.log('[bab4] build proyek (nest build) ...');
  const kodeBuild = await jalankan('npx.cmd', ['nest', 'build'], { shell: DI_WINDOWS });
  if (kodeBuild !== 0) {
    console.error('[bab4] build gagal, pengujian dibatalkan.');
    process.exitCode = 1;
    return;
  }

  console.log(`[bab4] menjalankan server baru di port ${PORT} ...`);
  // Server di-spawn langsung tanpa shell agar kill() pasti menghentikan proses Node-nya.
  const server = spawn(process.execPath, ['dist/main.js'], {
    ...opsi,
    env: { ...process.env, PORT },
  });
  const serverSelesai = new Promise((resolve) => {
    server.on('exit', resolve);
    server.on('error', resolve);
  });

  const siap = await tungguSiap();
  if (!siap) {
    console.error(`[bab4] server tidak siap dalam ${MAKS_TUNGGU_MS / 1000} detik.`);
    hentikan(server);
    await serverSelesai;
    process.exitCode = 1;
    return;
  }

  console.log(`[bab4] server siap di ${BASE}, menjalankan skenario ...\n`);
  // Teruskan BASE_URL agar skenario menunjuk ke port server yang benar (bukan default 3000).
  const kode = await jalankan(process.execPath, ['test-pengujian-bab4.mjs'], {
    env: { ...process.env, PORT, BASE_URL: BASE },
  });

  hentikan(server);
  await serverSelesai;

  console.log(`\n[bab4] selesai dengan exit code ${kode} (0 = semua skenario lulus).`);
  process.exitCode = kode;
}

void main();
