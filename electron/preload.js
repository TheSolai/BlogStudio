const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('blogstudio', {
    githubGet:    (path)          => ipcRenderer.invoke('gh-get', path),
    githubPut:    (path, content, msg) => ipcRenderer.invoke('gh-put', path, content, msg),
    githubDelete: (path, msg)    => ipcRenderer.invoke('gh-delete', path, msg),
    openExternal: (url)          => ipcRenderer.invoke('open-external', url),
    showMessageBox: (opts)       => ipcRenderer.invoke('show-message-box', opts),
    writeFile:    (path, content) => ipcRenderer.invoke('write-file', path, content),
    readFile:     (path)          => ipcRenderer.invoke('read-file', path),
    listDir:      (path)          => ipcRenderer.invoke('list-dir', path),
    solChat:     (msg)          => ipcRenderer.invoke('sol-chat', msg),
    onInit:       (cb)            => ipcRenderer.on('init', (event, data) => cb(data))
});
