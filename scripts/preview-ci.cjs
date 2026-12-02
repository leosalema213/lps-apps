const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), cp = require('node:child_process');
const { writeBuildManifest } = require('./build-manifest.cjs');
const root = path.resolve(__dirname, '..'), pkg = require('../package.json');
const version = pkg.version;
if (process.platform !== 'win32' || !/^\d+\.\d+\.\d+-preview\.[1-9]\d*$/.test(version)) throw new Error('Este fluxo exige Windows e uma versão preview válida.');
const lock = require('../package-lock.json');
if (lock.version !== version || lock.packages[''].version !== version) throw new Error('Versões de package.json e lockfile divergentes.');
function run(label, script, args = []) {
  console.log(`[${label}]`);
  const result = cp.spawnSync(process.execPath, [path.join(root, script), ...args], { cwd: root, stdio: 'inherit', windowsHide: true });
  if (result.error || result.status !== 0) throw result.error || new Error(`${label} falhou (${result.status}).`);
}
run('frontend', 'node_modules/vite/bin/vite.js', ['build']);
writeBuildManifest(path.join(root, 'dist'), version);
run('ícone', 'scripts/icon.cjs');
run('instalador', 'node_modules/electron-builder/cli.js', ['--win', 'nsis', '--x64', '--publish', 'never', `--config.electronDist=${path.join(root, 'node_modules/electron/dist')}`]);
run('ASAR', 'scripts/verify-package.cjs');
run('abertura isolada', 'scripts/startup.cjs');
const artifact = path.join(root, 'release', version, 'LPS-Hub-Instalar.exe');
const sha256 = crypto.createHash('sha256').update(fs.readFileSync(artifact)).digest('hex');
fs.writeFileSync(`${artifact}.sha256`, `${sha256}  LPS-Hub-Instalar.exe\n`);
fs.writeFileSync(path.join(path.dirname(artifact), 'build-report.json'), JSON.stringify({ version, sha256, complete: true, commit: process.env.GITHUB_SHA || null }, null, 2) + '\n');
console.log(`Preview ${version}: ${artifact}\nSHA-256: ${sha256}`);
