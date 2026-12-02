const { _electron: electron } = require('playwright');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const root = path.resolve(__dirname, '..');
(async () => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'agora-icon-'));
  const env = { ...process.env }; delete env.ELECTRON_RUN_AS_NODE;
  let app;
  try {
    app = await electron.launch({ args: [root, `--user-data-dir=${profile}`], env });
    const page = await app.firstWindow(), svg = fs.readFileSync(path.join(root, 'assets/logo.svg'), 'utf8'), frames = [];
    for (const size of [16, 24, 32, 48, 64, 128, 256]) {
      const data = await page.evaluate(async ({ svg, size }) => { const img = new Image(); img.src = 'data:image/svg+xml;base64,' + btoa(svg); await img.decode(); const canvas = document.createElement('canvas'); canvas.width = canvas.height = size; canvas.getContext('2d').drawImage(img, 0, 0, size, size); return canvas.toDataURL('image/png').split(',')[1]; }, { svg, size });
      const png = Buffer.from(data, 'base64'); frames.push({ size, png }); if (size === 256) fs.writeFileSync(path.join(root, 'assets/icon.png'), png);
    }
    const header = Buffer.alloc(6 + frames.length * 16); header.writeUInt16LE(1, 2); header.writeUInt16LE(frames.length, 4); let offset = header.length;
    frames.forEach(({ size, png }, i) => { const entry = 6 + i * 16; header[entry] = header[entry + 1] = size === 256 ? 0 : size; header.writeUInt16LE(1, entry + 4); header.writeUInt16LE(32, entry + 6); header.writeUInt32LE(png.length, entry + 8); header.writeUInt32LE(offset, entry + 12); offset += png.length; });
    fs.writeFileSync(path.join(root, 'assets/icon.ico'), Buffer.concat([header, ...frames.map(frame => frame.png)]));
  } finally { if (app) await app.close(); if (path.dirname(profile) === path.resolve(os.tmpdir()) && path.basename(profile).startsWith('agora-icon-')) fs.rmSync(profile, { recursive: true }); }
})().catch(error => { console.error(error); process.exitCode = 1; });
