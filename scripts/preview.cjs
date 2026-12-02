const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), cp = require('node:child_process');
const { writeBuildManifest } = require('./build-manifest.cjs');
const root = path.resolve(__dirname, '..'), releases = path.join(root, 'release'), stateDir = path.join(root, '.agora-build');
function run(label, script, args = []) {
  console.log(`[${label}]`);
  const result = cp.spawnSync(process.execPath, [script, ...args], { cwd: root, stdio: 'inherit', windowsHide: true });
  if (result.error || result.status !== 0) throw result.error || new Error(`${label} falhou (código ${result.status}).`);
}
function safeTree(target) {
  const stat = fs.lstatSync(target);
  if (!target.startsWith(releases + path.sep) || stat.isSymbolicLink() || fs.realpathSync(target) !== target) throw new Error(`Limpeza recusada: ${target}`);
  if (stat.isDirectory()) for (const entry of fs.readdirSync(target)) safeTree(path.join(target, entry));
}
try {
  if (process.platform !== 'win32') throw new Error('Preview de Windows requer Windows.');
  fs.mkdirSync(stateDir, { recursive: true });
  const lock = path.join(stateDir, 'preview.lock'), lockFd = fs.openSync(lock, 'wx');
  try {
    fs.mkdirSync(releases, { recursive: true });
    if (fs.lstatSync(releases).isSymbolicLink() || fs.realpathSync(releases) !== releases) throw new Error('Pasta release inválida.');
    const packageFile = path.join(root, 'package.json'), lockFile = path.join(root, 'package-lock.json');
    const pkg = JSON.parse(fs.readFileSync(packageFile)), lockPkg = JSON.parse(fs.readFileSync(lockFile));
    const match = /^(\d+\.\d+\.\d+)-preview\.(\d+)$/.exec(pkg.version);
    if (!match) throw new Error('Versão deve ser um preview, por exemplo 0.1.0-preview.1.');
    const counterFile = path.join(stateDir, 'counter.json');
    const previous = fs.existsSync(counterFile) ? JSON.parse(fs.readFileSync(counterFile, 'utf8')) : {};
    const existing = fs.readdirSync(releases).map(name => new RegExp(`^${match[1].replaceAll('.', '\\.')}\\-preview\\.(\\d+)$`).exec(name)).filter(Boolean).map(m => Number(m[1]));
    const n = Math.max(Number(match[2]) - 1, previous.base === match[1] ? previous.number : 0, ...existing) + 1;
    const version = `${match[1]}-preview.${n}`; fs.writeFileSync(counterFile, JSON.stringify({ base: match[1], number: n }) + '\n');
    pkg.version = version; lockPkg.version = version; if (lockPkg.packages?.['']) lockPkg.packages[''].version = version;
    fs.writeFileSync(packageFile, JSON.stringify(pkg, null, 2) + '\n'); fs.writeFileSync(lockFile, JSON.stringify(lockPkg, null, 2) + '\n');
    run('frontend', path.join(root, 'node_modules/vite/bin/vite.js'), ['build']);
    writeBuildManifest(path.join(root, 'dist'), version);
    run('ícone', path.join(root, 'scripts/icon.cjs'));
    run('instalador', path.join(root, 'node_modules/electron-builder/cli.js'), ['--win', 'nsis', '--x64', '--publish', 'never', `--config.electronDist=${path.join(root, 'node_modules/electron/dist')}`]);
    run('ASAR', path.join(root, 'scripts/verify-package.cjs'));
    run('abertura isolada', path.join(root, 'scripts/startup.cjs'));
    const folder = path.join(releases, version), artifact = path.join(folder, 'LPS-Hub-Instalar.exe');
    const digest = crypto.createHash('sha256').update(fs.readFileSync(artifact)).digest('hex');
    fs.writeFileSync(artifact + '.sha256', `${digest}  LPS-Hub-Instalar.exe\n`);
    fs.writeFileSync(path.join(folder, 'build-report.json'), JSON.stringify({ version, sha256: digest, complete: true }, null, 2) + '\n');
    const builds = fs.readdirSync(releases, { withFileTypes: true }).filter(e => e.isDirectory() && /^\d+\.\d+\.\d+-preview\.\d+$/.test(e.name)).map(e => ({ target: path.join(releases, e.name), name: e.name })).filter(e => { try { return JSON.parse(fs.readFileSync(path.join(e.target, 'build-report.json'))).complete === true; } catch { return false; } }).sort((a, b) => fs.statSync(b.target).mtimeMs - fs.statSync(a.target).mtimeMs);
    const keep = new Set([version, ...builds.filter(b => b.name !== version).slice(0, 1).map(b => b.name)]);
    for (const build of builds.filter(b => !keep.has(b.name))) { safeTree(build.target); fs.rmSync(build.target, { recursive: true }); console.log(`Removido: ${build.name}`); }
    console.log(`Preview: ${artifact}\nSHA-256: ${digest}`);
  } finally { fs.closeSync(lockFd); fs.unlinkSync(lock); }
} catch (error) { console.error(error.stack || error); process.exitCode = 1; }
