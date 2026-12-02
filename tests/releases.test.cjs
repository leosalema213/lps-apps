const test = require('node:test');
const assert = require('node:assert/strict');
const { parseRelease } = require('../electron/releases.cjs');

test('seleciona somente instalador e verificação com nomes esperados', () => {
  const release = { tag_name: 'v0.1.2', published_at: '2026-01-01T00:00:00Z', assets: [{ name: 'Pacton_0.1.2_x64-setup.exe', size: 123 }, { name: 'Pacton_0.1.2_x64-setup.exe.sha256' }] };
  assert.equal(parseRelease('compressao', release).installerAvailable, true);
  release.assets[1].name = 'outro.sha256';
  assert.equal(parseRelease('compressao', release).installerAvailable, false);
});
test('não aceita prerelease ou tag inválida como versão estável', () => {
  assert.throws(() => parseRelease('organon', { tag_name: 'v1.0.0', prerelease: true, assets: [] }));
  assert.throws(() => parseRelease('organon', { tag_name: '../1.0.0', assets: [] }));
});
