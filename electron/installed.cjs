const fs = require('node:fs/promises');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const execute = promisify(execFile);
const products = Object.freeze({
  organon: [{ key: '4c783206-3892-59e2-a791-c412a20f44cd', executables: ['organon.exe', 'compasso.exe'] }],
  player: [{ key: '6f86e363-7378-5c70-a2f6-139a8eb42ba6', executables: ['player de aulas.exe'] }],
  mouse: [{ key: 'MouseScroll', executables: ['mouse scroll.exe'] }],
  compressao: [{ key: 'Pacton', executables: ['lps-toolkit.exe', 'pacton.exe'] }, { key: 'LpsToolkit', executables: ['lps-toolkit.exe', 'pacton.exe'] }]
});
const roots = ['HKCU', 'HKLM'];
const uninstall = 'Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall';
function iconPath(value) { return (value || '').trim().replace(/,\s*-?\d+\s*$/, '').trim().replace(/^"|"$/g, ''); }
function parseValues(output) {
  const result = {};
  for (const line of output.split(/\r?\n/)) { const match = /^\s*(DisplayIcon|DisplayVersion)\s+REG_(?:SZ|EXPAND_SZ)\s+(.+?)\s*$/.exec(line); if (match) result[match[1]] = match[2]; }
  return result;
}
function compareVersions(a, b) {
  const parse = value => /^(\d+)\.(\d+)\.(\d+)(?:-preview\.(\d+))?$/.exec(value || '');
  const left = parse(a), right = parse(b); if (!left || !right) return null;
  for (let i = 1; i <= 3; i++) { const diff = Number(left[i]) - Number(right[i]); if (diff) return Math.sign(diff); }
  if (!left[4] && right[4]) return 1; if (left[4] && !right[4]) return -1;
  return Math.sign(Number(left[4] || 0) - Number(right[4] || 0));
}
async function detect(id) {
  if (!Object.hasOwn(products, id)) return null;
  for (const product of products[id]) for (const root of roots) for (const view of ['64', '32']) {
    try {
      const { stdout } = await execute('reg.exe', ['query', `${root}\\${uninstall}\\${product.key}`, `/reg:${view}`], { windowsHide: true, timeout: 5000, maxBuffer: 32768 });
      const fields = parseValues(stdout), executable = iconPath(fields.DisplayIcon);
      if (!path.win32.isAbsolute(executable) || !product.executables.includes(path.win32.basename(executable).toLowerCase())) continue;
      const info = await fs.stat(executable); if (!info.isFile()) continue;
      return { executable, version: /^\d+\.\d+\.\d+(?:-preview\.\d+)?$/.test(fields.DisplayVersion || '') ? fields.DisplayVersion : null };
    } catch { /* A missing key or executable is not an installation. */ }
  }
  return null;
}
async function detectAll() { return Object.fromEntries(await Promise.all(Object.keys(products).map(async id => { const item = await detect(id); return [id, item ? { installed: true, version: item.version } : { installed: false }]; }))); }
module.exports = { detect, detectAll, compareVersions, parseValues, iconPath };
