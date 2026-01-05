// preload.js (VERSI UNTUK contextIsolation: false)
const { ipcRenderer } = require('electron');

// Mengekspos ipcRenderer ke window global (kurang aman, tapi berfungsi dengan contextIsolation: false)
window.api = {
    getTodos: () => ipcRenderer.invoke('get-todos'),
    saveTodos: (todos) => ipcRenderer.send('save-todos', todos)
};