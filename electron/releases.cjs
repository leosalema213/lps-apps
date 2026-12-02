const fs = require('node:fs/promises');
const path = require('node:path');

const catalog = Object.freeze({
  organon: { repo: 'Organon', asset: () => 'Organon-Instalar.exe' },
  player: { repo: 'telegram-player-aulas', asset: () => 'Player-de-Aulas-Instalar.exe' },
  mouse: { repo: 'inverter-scroll-mouse', asset: () => 'MouseScroll-Instalar.exe' },
  compressao: { repo: 'app-compressao', asset: version => `Pacton_${version}_x64-setup.exe` }
});
const versionPattern = /^v?(\d+\.\d+\.\d+)$/;
function parseRelease(id, data) {
  if (!data || data.draft || data.prerelease || typeof data.tag_name !== 'string') throw new Error('Release estável inválida.');
  const version = versionPattern.exec(data.tag_name)?.[1];
  if (!version || !Array.isArray(data.assets)) throw new Error('Versão ou arquivos da Release inválidos.');
  const name = catalog[id].asset(version);
  const asset = data.assets.find(item => item.name === name);
  const checksum = data.assets.find(item => item.name === `${name}.sha256`);
  const validAsset = !!asset && Number.isSafeInteger(asset.size) && asset.size > 0 && asset.size <= 1024 ** 3;
  const integrity = validAsset && (/^sha256:[a-f0-9]{64}$/i.test(asset.digest || '') || !!checksum);
  return { version, date: typeof data.published_at === 'string' && Number.isFinite(Date.parse(data.published_at)) ? data.published_at : null, installerAvailable: !!integrity };
}
function service(userData) {
  const cacheFile = path.join(userData, 'releases-cache.json');
  async function load() {
    try { const data = JSON.parse(await fs.readFile(cacheFile, 'utf8')); return data.schema === 1 && data.items && typeof data.items === 'object' ? data.items : {}; } catch { return {}; }
  }
  async function check() {
    const old = await load();
    const entries = await Promise.all(Object.entries(catalog).map(async ([id, item]) => {
      const cached = old[id], headers = { 'User-Agent': 'LPS-Hub', Accept: 'application/vnd.github+json' };
      if (typeof cached?.etag === 'string' && cached.etag.length < 256) headers['If-None-Match'] = cached.etag;
      try {
        const response = await fetch(`https://api.github.com/repos/leosalema213/${item.repo}/releases/latest`, { headers, signal: AbortSignal.timeout(15000), redirect: 'error' });
        if (response.status === 304 && cached?.release) return [id, { ...cached, checkedAt: new Date().toISOString(), state: 'online' }];
        if (response.status === 404) return [id, { state: 'unavailable', checkedAt: new Date().toISOString(), message: 'Nenhuma Release estável encontrada.' }];
        if (!response.ok) throw new Error(response.status === 403 || response.status === 429 ? 'Limite de consultas do GitHub atingido.' : `GitHub respondeu HTTP ${response.status}.`);
        const release = parseRelease(id, await response.json());
        return [id, { state: 'online', checkedAt: new Date().toISOString(), etag: response.headers.get('etag'), release }];
      } catch (error) {
        return [id, { ...(cached?.release ? { release: cached.release, etag: cached.etag, checkedAt: cached.checkedAt } : {}), state: 'offline', message: error.name === 'TimeoutError' ? 'Consulta demorou demais.' : error.message }];
      }
    }));
    const items = Object.fromEntries(entries);
    await fs.mkdir(userData, { recursive: true });
    const tmp = `${cacheFile}.tmp`;
    await fs.writeFile(tmp, JSON.stringify({ schema: 1, items }), 'utf8');
    await fs.rename(tmp, cacheFile);
    return items;
  }
  return { check, load };
}
module.exports = { service, parseRelease, catalog };
