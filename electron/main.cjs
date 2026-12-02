const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('node:path');
const { service } = require('./releases.cjs');
const { detect, detectAll } = require('./installed.cjs');
const { AppUpdates } = require('./updates.cjs');
const { spawn } = require('node:child_process');
const repos = Object.freeze({ organon: 'Organon', player: 'telegram-player-aulas', mouse: 'inverter-scroll-mouse', compressao: 'app-compressao' });
app.whenReady().then(async () => {
  let win;
  const allowedHosts = new Set(['api.github.com', 'github.com', 'release-assets.githubusercontent.com', 'objects.githubusercontent.com']);
  async function safeFetch(url, options = {}) {
    let next = url;
    for (let i = 0; i < 6; i++) {
      const parsed = new URL(next);
      if (parsed.protocol !== 'https:' || !allowedHosts.has(parsed.hostname) || parsed.username || parsed.password || parsed.port) throw new Error('Origem da atualização não permitida.');
      const response = await fetch(parsed, { ...options, redirect: 'manual' });
      if (![301, 302, 303, 307, 308].includes(response.status)) return response;
      const location = response.headers.get('location'); if (!location) throw new Error('Redirecionamento inválido.');
      next = new URL(location, parsed).href;
    }
    throw new Error('Redirecionamentos demais.');
  }
  const updater = new AppUpdates({ version: app.getVersion(), cacheDir: path.join(app.getPath('userData'), 'updates'), fetchImpl: safeFetch,
    emit: state => { if (win && !win.isDestroyed()) win.webContents.send('updates:status', state); },
    launchInstaller: file => new Promise((resolve, reject) => { const child = spawn(file, ['/S', '--updated', '--force-run'], { detached: true, stdio: 'ignore', windowsHide: true }); child.once('error', reject); child.once('spawn', () => { child.unref(); resolve(); }); }),
    onQuit: () => setTimeout(() => app.quit(), 100) });
  if (app.isPackaged && await updater.resumeScheduled()) return;
  win = new BrowserWindow({ title: 'LPS Hub', icon: path.join(__dirname, '../assets/icon.ico'), width: 1440, height: 820, minWidth: 700, minHeight: 520, frame: false, backgroundColor: '#101010', webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false } });
  const releases = service(app.getPath('userData'));
  let checking = null;
  ipcMain.handle('releases:cached', event => event.sender === win.webContents ? releases.load() : {});
  ipcMain.handle('installed:list', event => event.sender === win.webContents ? detectAll() : {});
  ipcMain.handle('updates:status', event => event.sender === win.webContents ? updater.state : null);
  for (const [name, method] of Object.entries({ check: 'check', download: 'download', install: 'install', schedule: 'schedule', cancel: 'cancelSchedule' })) {
    ipcMain.handle(`updates:${name}`, event => event.sender === win.webContents ? updater[method]() : null);
  }
  ipcMain.handle('installed:open', async (event, id) => {
    if (event.sender !== win.webContents || typeof id !== 'string' || !Object.hasOwn(repos, id)) return { ok: false, message: 'Aplicativo inválido.' };
    const item = await detect(id);
    if (!item) return { ok: false, message: 'Instalação não encontrada. Verifique se o aplicativo foi movido ou removido.' };
    const error = await shell.openPath(item.executable);
    return error ? { ok: false, message: 'Não foi possível abrir o aplicativo.' } : { ok: true };
  });
  ipcMain.handle('releases:check', event => {
    if (event.sender !== win.webContents) return {};
    if (!checking) checking = releases.check().finally(() => { checking = null; });
    return checking;
  });
  win.loadFile(path.join(__dirname, '../dist/index.html'));
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  ipcMain.on('window', (event, action) => {
    if (event.sender !== win.webContents) return;
    if (action === 'minimize') win.minimize();
    else if (action === 'maximize') win.isMaximized() ? win.unmaximize() : win.maximize();
    else if (action === 'close') win.close();
  });
  ipcMain.handle('repository', (event, id) => {
    if (event.sender !== win.webContents || typeof id !== 'string' || !Object.hasOwn(repos, id)) return false;
    return shell.openExternal(`https://github.com/leosalema213/${repos[id]}`).then(() => true);
  });
});
app.on('window-all-closed', () => app.quit());
