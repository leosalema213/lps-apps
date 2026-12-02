const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('agora', {
  window: action => ipcRenderer.send('window', action),
  openRepository: id => ipcRenderer.invoke('repository', id),
  cachedReleases: () => ipcRenderer.invoke('releases:cached'),
  checkReleases: () => ipcRenderer.invoke('releases:check'),
  installed: () => ipcRenderer.invoke('installed:list'),
  openInstalled: id => ipcRenderer.invoke('installed:open', id),
  updatesStatus: () => ipcRenderer.invoke('updates:status'),
  update: action => ['check', 'download', 'install', 'schedule', 'cancel'].includes(action) ? ipcRenderer.invoke(`updates:${action}`) : Promise.resolve(null),
  onUpdate: callback => { const listener = (_, state) => callback(state); ipcRenderer.on('updates:status', listener); return () => ipcRenderer.removeListener('updates:status', listener); }
});
