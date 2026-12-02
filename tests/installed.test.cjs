const test = require('node:test');
const assert = require('node:assert/strict');
const { compareVersions, iconPath, parseValues } = require('../electron/installed.cjs');
const { isNewer } = require('../electron/updates.cjs');

test('interpreta versão e caminho do registro do Windows', () => {
  const values = parseValues('    DisplayIcon    REG_SZ    "C:\\Apps\\Pacton\\lps-toolkit.exe",0\r\n    DisplayVersion    REG_SZ    0.1.2\r\n');
  assert.equal(iconPath(values.DisplayIcon), 'C:\\Apps\\Pacton\\lps-toolkit.exe');
  assert.equal(values.DisplayVersion, '0.1.2');
});
test('compara versões e previews sem oferecer downgrade', () => {
  assert.equal(compareVersions('0.2.0', '0.1.9'), 1);
  assert.equal(compareVersions('1.1.0', '1.1.0-preview.4'), 1);
  assert.equal(compareVersions('0.1.0', '1.0.0'), -1);
  assert.equal(isNewer('v0.1.0', '0.1.0-preview.1'), true);
  assert.equal(isNewer('v0.0.9', '0.1.0-preview.1'), false);
});
