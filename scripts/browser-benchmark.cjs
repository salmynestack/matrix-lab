/**
 * Pemeriksaan end-to-end dan benchmark otomatis Matrix Lab di Chromium (opsional).
 *
 * Skrip ini mengoperasikan aplikasi seperti pengguna: mengunggah creditcard.csv, menjalankan
 * ketiga mode eksperimen lewat tombol di halaman Eksperimen, menguji pembatalan, mengunduh
 * hasil dengan tombol "Unduh CSV" / "Unduh JSON lengkap", lalu memeriksa tampilan ponsel 390 px.
 * Seluruh angka waktu berasal dari benchmark.worker aplikasi, bukan dari skrip ini.
 *
 * Prasyarat:
 *   npm install --no-save playwright && npx playwright install chromium
 *   npm run build && npm run preview      (biarkan berjalan, default http://localhost:4173/)
 *
 * Pemakaian:
 *   node scripts/browser-benchmark.cjs <path creditcard.csv> <folder hasil> <folder screenshot> [url]
 */
const { chromium } = require('playwright');
const fs = require('node:fs');

const [csvPath, outDir, shotDir, baseUrl = 'http://localhost:4173/'] = process.argv.slice(2);
if (!csvPath || !outDir || !shotDir) {
  console.error('Pemakaian: node scripts/browser-benchmark.cjs <creditcard.csv> <folder hasil> <folder screenshot> [url]');
  process.exit(1);
}
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(shotDir, { recursive: true });
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const BIG_M = ['10.000', '50.000', '100.000', '284.807'];

async function exportRun(page, name) {
  const [csv] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Unduh CSV' }).click()]);
  await csv.saveAs(`${outDir}/${name}.csv`);
  const [json] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Unduh JSON lengkap' }).click()]);
  await json.saveAs(`${outDir}/${name}.json`);
}

async function runToEnd(page) {
  const t0 = Date.now();
  await page.getByRole('button', { name: 'Jalankan eksperimen' }).click();
  await page.waitForSelector('text=Menjalankan:', { timeout: 10_000 });
  await page.waitForSelector('text=Selesai.', { timeout: 30 * 60_000 });
  return Date.now() - t0;
}

async function chooseMode(page, label) {
  await page.getByRole('radio', { name: new RegExp(label) }).check();
  await page.waitForTimeout(200);
}

async function pressChip(page, text) {
  const chip = page.getByRole('button', { name: text, exact: true });
  if ((await chip.getAttribute('aria-pressed')) !== 'true') await chip.click();
}

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 } });
  const page = await ctx.newPage();
  const problems = [];
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(`[${m.type()}] ${m.text()}`));
  page.on('pageerror', (e) => problems.push(`[pageerror] ${e.message}`));

  await page.goto(`${baseUrl}#/studi-kasus`);
  const t0 = Date.now();
  await page.setInputFiles('[data-testid="dataset-input"]', csvPath);
  await page.waitForSelector('text=Dataset siap.', { timeout: 300_000 });
  log('dataset dimuat (ms):', Date.now() - t0);
  await page.screenshot({ path: `${shotDir}/01-studi-kasus.png`, fullPage: true });

  await page.goto(`${baseUrl}#/eksperimen`);
  await page.waitForTimeout(500);

  await chooseMode(page, 'Pembentukan matriks korelasi');
  for (const c of BIG_M) await pressChip(page, c);
  log('korelasi selesai (ms):', await runToEnd(page));
  await exportRun(page, 'correlation');
  await page.screenshot({ path: `${shotDir}/02-eksperimen-korelasi.png`, fullPage: true });

  await chooseMode(page, 'Transformasi data transaksi');
  for (const c of BIG_M) await pressChip(page, c);
  log('transformasi selesai (ms):', await runToEnd(page));
  await exportRun(page, 'transform');
  await page.screenshot({ path: `${shotDir}/03-eksperimen-transformasi.png`, fullPage: true });

  // Uji pembatalan: jalankan benchmark persegi sampai n = 1.024 lalu batalkan setelah 4 detik.
  await chooseMode(page, 'Benchmark matriks persegi');
  await pressChip(page, '1.024');
  await page.getByRole('button', { name: 'Jalankan eksperimen' }).click();
  await page.waitForSelector('text=Menjalankan:', { timeout: 10_000 });
  await page.waitForTimeout(4000);
  await page.getByRole('button', { name: 'Batalkan eksperimen' }).click();
  await page.waitForSelector('text=Eksperimen dibatalkan.', { timeout: 10_000 });
  log('pembatalan:', (await page.locator('text=Eksperimen dibatalkan.').first().innerText()).replace(/\s+/g, ' '));
  log('tombol Jalankan aktif kembali:', await page.getByRole('button', { name: 'Jalankan eksperimen' }).isEnabled());
  await page.screenshot({ path: `${shotDir}/04-eksperimen-dibatalkan.png` });

  // Analisis tambahan dengan varian hibrida (threshold 64), lalu hasil utama Strassen murni.
  await page.getByRole('checkbox', { name: /Strassen hibrida/ }).check();
  log('persegi + hibrida selesai (ms):', await runToEnd(page));
  await exportRun(page, 'square-hybrid64');
  await page.getByRole('checkbox', { name: /Strassen hibrida/ }).uncheck();
  log('persegi selesai (ms):', await runToEnd(page));
  await exportRun(page, 'square');
  await page.screenshot({ path: `${shotDir}/05-eksperimen-persegi.png`, fullPage: true });

  await page.goto(`${baseUrl}#/analisis`);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${shotDir}/06-analisis.png`, fullPage: true });
  await page.goto(`${baseUrl}#/dokumentasi`);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${shotDir}/07-dokumentasi.png`, fullPage: true });

  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const mp = await mobile.newPage();
  for (const route of ['studi-kasus', 'eksperimen', 'analisis', 'dokumentasi']) {
    await mp.goto(`${baseUrl}#/${route}`);
    await mp.waitForTimeout(700);
    // Fungsi ini dijalankan di halaman (browser), bukan di Node.js.
    // eslint-disable-next-line no-undef
    const overflow = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    log(`ponsel ${route}: overflow horizontal ${overflow} px`);
    await mp.screenshot({ path: `${shotDir}/m-${route}.png` });
  }
  log('peringatan/galat konsol:', problems.length ? `\n${problems.join('\n')}` : 'tidak ada');
  await browser.close();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
