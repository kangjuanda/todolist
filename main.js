// main.js

// PERBAIKAN: Tambahkan 'Menu' ke daftar require dari 'electron'
const { app, BrowserWindow, ipcMain, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

// INI KINI BERFUNGSI karena 'Menu' sudah didefinisikan di baris 1
Menu.setApplicationMenu(null); // Nonaktifkan menu default

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1000, // Ukuran diperbesar sedikit agar sesuai konten
    height: 700, // Ukuran diperbesar sedikit agar sesuai konten
    webPreferences: {
      // Catatan: contextIsolation dan nodeIntegration false adalah praktik terbaik 
      // jika Anda menggunakan preload, namun untuk aplikasi sederhana ini,
      // kita pertahankan setup agar sesuai dengan IPC Anda.
      nodeIntegration: false,
      contextIsolation: false, 
      preload: path.join(__dirname, 'preload.js')
    }
  });

  mainWindow.loadFile('index.html');
  // mainWindow.webContents.openDevTools(); 
}

// =======================================================
// LOGIKA SISTEM FILE (NODE.JS)
// =======================================================

function loadTodos() {
    // TENTUKAN DATA_PATH DI SINI, memastikan app.getPath() sudah tersedia.
    const DATA_PATH = path.join(app.getPath('userData'), 'todos.json');

    try {
        if (fs.existsSync(DATA_PATH)) {
            const data = fs.readFileSync(DATA_PATH, 'utf-8');
            console.log('[LOAD SUCCESS] Data ditemukan dan dimuat dari:', DATA_PATH);
            return JSON.parse(data) || []; 
        } else {
            console.warn('[LOAD INFO] File todos.json belum ada, memulai dengan array kosong.');
        }
    } catch (error) {
        console.error('Error loading todos (mengembalikan array kosong):', error);
    }
    return []; 
}

function saveTodos(todos) {
    // TENTUKAN DATA_PATH DI SINI, memastikan app.getPath() sudah tersedia.
    const DATA_PATH = path.join(app.getPath('userData'), 'todos.json');

    try {
        fs.writeFileSync(DATA_PATH, JSON.stringify(todos, null, 2));
        // --- LOG KONFIRMASI SUCCESS ---
        console.log(`[SAVE SUCCESS] Data berhasil disimpan ke: ${DATA_PATH}. Jumlah tugas: ${todos.length}`);
    } catch (error) {
        // --- LOG KONFIRMASI FAILURE ---
        console.error('[SAVE FAILED] Gagal menyimpan data ke file:', error);
    }
}

// =======================================================
// PENDAFTARAN HANDLER IPC
// =======================================================

ipcMain.handle('get-todos', async () => {
    return loadTodos();
});

ipcMain.on('save-todos', (event, todos) => {
    saveTodos(todos);
});

// =======================================================
// LOGIKA STARTUP APLIKASI
// =======================================================

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});