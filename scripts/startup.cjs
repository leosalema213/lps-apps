const { _electron: electron } = require('playwright');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const root = path.resolve(__dirname, '..'), { version } = require('../package.json');
(async () => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'agora-startup-')), env = { ...process.env }; delete env.ELECTRON_RUN_AS_NODE;
  let app;
  try {
    app = await electron.launch({ executablePath: path.join(root, 'release', version, 'win-unpacked', 'LPS Hub.exe'), args: [`--user-data-dir=${profile}`], env });
    const page = await app.firstWindow(), errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.getByRole('heading', { name: 'Aplicativos', exact: true }).waitFor({ timeout: 15000 });
    const brand = await page.locator('.hub-wordmark').evaluate(element => getComputedStyle(element).backgroundImage);
    if (!brand || brand === 'none') throw new Error('A imagem da marca não foi aplicada.');
    const info = await app.evaluate(({ app }) => ({ version: app.getVersion(), packaged: app.isPackaged }));
    if (!info.packaged || info.version !== version || errors.length) throw new Error(`Abertura inválida: ${JSON.stringify({ info, errors })}`);
    console.log(`Abertura isolada confirmada: ${version}`);
  } finally { if (app) await app.close(); if (path.dirname(profile) === path.resolve(os.tmpdir()) && path.basename(profile).startsWith('agora-startup-')) fs.rmSync(profile, { recursive: true }); }
})().catch(error => { console.error(error); process.exitCode = 1; });
