// =======================================================
// renderer.js - KODE FINAL DAN TERSTRUKTUR
// =======================================================

// Variabel Global: Dideklarasikan HANYA SATU KALI di level paling atas file.
let todos = []; 

// Kunci Status Baru
const STATUSES = {
    TODO: 'todo',
    IN_PROGRESS: 'in_progress',
    DONE: 'done'
};

// Ubah currentFilter untuk mendukung status baru
let currentFilter = 'all'; // Default filter: 'all', 'todo', 'in_progress', 'done'


// =======================================================
// FUNGSI PERSISTENSI DATA (Load & Save) - Global
// =======================================================

function saveData() {
    if (window.api && window.api.saveTodos) {
        window.api.saveTodos(todos);
        console.log('[RENDERER] Memanggil saveTodos. Jumlah tugas yang dikirim:', todos.length);
    }
}

async function loadData() {
    const todoList = document.getElementById('todo-list');

    if (window.api && window.api.getTodos) {
        try {
            todos = await window.api.getTodos();
            
            // --- LOGIKA MIGRASI DATA & ID CHECK (MEMPERBARUI status/done) ---
            let isDataMigrated = false;
            todos = todos.map(todo => {
                if (!todo.id || typeof todo.id !== 'string') {
                    todo.id = Date.now().toString() + Math.random().toString(36).substring(2, 9);
                    isDataMigrated = true;
                }
                
                // MIGRASI: Mengubah 'done' (boolean) ke 'status' (string)
                if (typeof todo.done === 'boolean') {
                    todo.status = todo.done ? STATUSES.DONE : STATUSES.TODO;
                    delete todo.done; // Hapus properti lama
                    isDataMigrated = true;
                }
                if (!todo.status) {
                     // Jika data lama tidak memiliki 'status' dan tidak memiliki 'done', set default
                    todo.status = STATUSES.TODO; 
                    isDataMigrated = true;
                }

                return todo;
            });
            
            if (isDataMigrated) {
                saveData();
                console.info('[RENDERER] Data lama berhasil dimigrasi ID/tipe data/status dan disimpan kembali.');
            }
            
            console.log('[RENDERER] Data dimuat sukses. Jumlah tugas:', todos.length); 
            
        } catch (error) {
            console.error('[RENDERER] Gagal memuat data dari IPC:', error);
            todos = [];
        }
    }
    renderTodos();
}


// =======================================================
// FUNGSI BANTUAN - Global
// =======================================================

window.setFilter = (filter) => {
    currentFilter = filter;

    // Atur status aktif pada tombol filter di HTML
    document.getElementById('filter-all').classList.remove('active');
    document.getElementById('filter-done').classList.remove('active');
    
    // Hapus filter lama (jika ada di HTML)
    const filterActiveOld = document.getElementById('filter-active');
    if (filterActiveOld) filterActiveOld.classList.remove('active');
    
    // Untuk filter baru
    const filterTodo = document.getElementById('filter-todo');
    if (filterTodo) filterTodo.classList.remove('active');
    
    const filterInProgress = document.getElementById('filter-in_progress');
    if (filterInProgress) filterInProgress.classList.remove('active');
    

    // Pastikan ID filter yang sesuai dengan parameter 'filter'
    const filterElement = document.getElementById(`filter-${filter}`);
    if (filterElement) {
        filterElement.classList.add('active');
    }

    console.log(`[RENDERER] Filter diubah ke: ${filter}`);
    renderTodos();
}

// =======================================================
// FUNGSI BARU: updateStatus() (Menggantikan toggleDone)
// =======================================================
window.updateStatus = (id, newStatus) => {
    const index = todos.findIndex(t => t.id === String(id)); 

    if (index !== -1) { 
        todos[index].status = newStatus;
        renderTodos();
        saveData();
        console.log(`[RENDERER] Status tugas ID:${id} diubah menjadi: ${newStatus}.`);
    } else {
        console.error('ID tugas tidak valid:', id, `Tugas tidak ditemukan.`);
    }
};

function getCurrentDateTime() {
    return new Date().toLocaleString('id-ID', {
        year: 'numeric', month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
}

function formatDeadline(dateTimeStr) {
    if (!dateTimeStr) return 'Tidak ada';
    const date = new Date(dateTimeStr);
    return date.toLocaleString('id-ID', {
        year: 'numeric', month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
}

function isOverdue(deadlineStr, status) {
    // Tugas dianggap Overdue jika ada deadline dan status BUKAN DONE
    if (!deadlineStr || status === STATUSES.DONE) return false;
    const deadline = new Date(deadlineStr).getTime();
    return deadline < Date.now();
}


// =======================================================
// FUNGSI TAMPILAN DAN LOGIKA UTAMA - Global
// =======================================================

function renderTodos() {
    const todoList = document.getElementById('todo-list');
    if (!todoList) return; 

    todoList.innerHTML = '';
    
    // Warna dan Label untuk status yang berbeda
    const BORDER_COLORS = {
        [STATUSES.TODO]: 'border-warning',
        [STATUSES.IN_PROGRESS]: 'border-info',
        [STATUSES.DONE]: 'border-success'
    };
    
    const BADGE_COLORS = {
        [STATUSES.TODO]: 'bg-warning',
        [STATUSES.IN_PROGRESS]: 'bg-info',
        [STATUSES.DONE]: 'bg-success'
    };
    
    const STATUS_LABELS = {
        [STATUSES.TODO]: 'To Do',
        [STATUSES.IN_PROGRESS]: 'In Progress',
        [STATUSES.DONE]: 'Selesai'
    };
    
    // 1. LOGIKA SORTING (Prioritas: Status: TODO > IN_PROGRESS > DONE, lalu Deadline terdekat)
    const sortedTodos = todos.slice().sort((a, b) => {
        // Status Order: TODO(0), IN_PROGRESS(1), DONE(2)
        const statusOrder = [STATUSES.TODO, STATUSES.IN_PROGRESS, STATUSES.DONE];
        const orderA = statusOrder.indexOf(a.status);
        const orderB = statusOrder.indexOf(b.status);

        if (orderA !== orderB) {
            return orderA - orderB; 
        }
        
        // Jika status sama, urutkan berdasarkan deadline terdekat
        const deadlineA = a.deadline ? new Date(a.deadline).getTime() : Infinity;
        const deadlineB = b.deadline ? new Date(b.deadline).getTime() : Infinity;

        return deadlineA - deadlineB; 
    });

    // 2. LOGIKA FILTERING
    const filteredTodos = sortedTodos.filter(todo => {
        if (currentFilter === 'all') {
            return true;
        }
        // Filter berdasarkan status yang sama dengan currentFilter
        return todo.status === currentFilter;
    });
    
    // 3. PENANGANAN DAFTAR KOSONG (BERDASARKAN FILTER)
    if (filteredTodos.length === 0) {
        let message;
        if (currentFilter !== 'all') {
            message = `Tidak ada tugas dengan status "${STATUS_LABELS[currentFilter] || currentFilter}".`;
        } else {
            message = 'Belum ada tugas. Silakan tambahkan!';
        }
        todoList.innerHTML = `<div class="text-center text-muted mt-4">${message}</div>`;
        return;
    }

    
    // 4. LOOPING menggunakan filteredTodos
    filteredTodos.forEach((todo) => { 
        
        const cardBorderClass = BORDER_COLORS[todo.status] || BORDER_COLORS[STATUSES.TODO];
        const badgeColorClass = BADGE_COLORS[todo.status] || BADGE_COLORS[STATUSES.TODO];
        const isDone = todo.status === STATUSES.DONE; // Cek status DONE
        
        // Membuat Dropdown Status untuk mengubah status
        const statusDropdown = `
            <div class="dropdown">
                <button class="btn btn-sm btn-secondary dropdown-toggle" type="button" 
                        data-bs-toggle="dropdown" aria-expanded="false">
                    Ubah Status
                </button>
                <ul class="dropdown-menu">
                    <li><a class="dropdown-item ${todo.status === STATUSES.TODO ? 'active' : ''}" 
                           href="#" onclick="updateStatus('${todo.id}', '${STATUSES.TODO}')">
                           To Do
                        </a>
                    </li>
                    <li><a class="dropdown-item ${todo.status === STATUSES.IN_PROGRESS ? 'active' : ''}" 
                           href="#" onclick="updateStatus('${todo.id}', '${STATUSES.IN_PROGRESS}')">
                           In Progress
                        </a>
                    </li>
                    <li><a class="dropdown-item ${todo.status === STATUSES.DONE ? 'active' : ''}" 
                           href="#" onclick="updateStatus('${todo.id}', '${STATUSES.DONE}')">
                           Selesai
                        </a>
                    </li>
                </ul>
            </div>
        `;
        
        const card = document.createElement('div');
        card.className = `card shadow-sm mb-3 ${cardBorderClass}`; 
        
        card.innerHTML = `
            <div class="card-body">
                <div class="d-flex justify-content-between">
                    <h5 class="card-title ${isDone ? 'text-decoration-line-through text-success' : ''}">${todo.title}</h5>
                    <span class="badge ${badgeColorClass}">${STATUS_LABELS[todo.status]}</span>
                </div>
                <p class="card-text text-muted small mb-1">${todo.description}</p>
                <hr>
                <p class="card-text small mb-1">
                    **Dibuat:** ${todo.created}
                </p>
                <p class="card-text small mb-3">
                    **Deadline:** <span class="${isOverdue(todo.deadline, todo.status) ? 'text-danger fw-bold' : 'fw-bold'}">${formatDeadline(todo.deadline)}</span>
                </p>

                <div class="d-flex justify-content-between align-items-center">
                    ${statusDropdown}
                    <button class="btn btn-sm btn-danger" onclick="deleteTodo('${todo.id}')">
                        Hapus
                    </button>
                </div>
            </div>
        `;
        
        todoList.appendChild(card);
    });
}

function addTodo() {
    const titleInput = document.getElementById('title-input');
    const descInput = document.getElementById('desc-input');
    const deadlineInput = document.getElementById('deadline-input');

    const title = titleInput.value.trim();
    const description = descInput.value.trim();
    const deadline = deadlineInput.value; 

    if (title) {
        todos.push({
            id: Date.now().toString() + Math.random().toString(36).substring(2, 9),
            title: title,
            description: description,
            created: getCurrentDateTime(),
            deadline: deadline,
            status: STATUSES.TODO // Status default baru
        });
        
        titleInput.value = '';
        descInput.value = '';
        deadlineInput.value = '';
        
        console.log('[RENDERER] Tugas berhasil ditambahkan.'); 

        titleInput.focus(); 

        renderTodos();
        saveData(); 
        
    } else {
         console.warn('[RENDERER] Judul Tugas wajib diisi! Tidak ada tugas yang ditambahkan.'); 
         titleInput.focus();
    }
}


// =======================================================
// FUNGSI GLOBAL IPC (DIPANGGIL DARI HTML) - Global
// =======================================================

// Pastikan window.toggleDone sudah Dihapus di sini

window.deleteTodo = (id) => {
    const index = todos.findIndex(t => t.id === String(id)); 

    if (index !== -1) { 
        const deletedTitle = todos[index].title;
        todos.splice(index, 1);
        renderTodos();
        saveData();
        console.log(`[RENDERER] Tugas berhasil dihapus: ${deletedTitle}.`);
    } else {
        console.error('ID tugas tidak valid:', id, `Tugas tidak ditemukan di array 'todos'.`);
    }
}; 

// =======================================================
// INITIALIZATION: Event listener utama DOM
// =======================================================

document.addEventListener('DOMContentLoaded', () => {
    const addBtn = document.getElementById('add-btn');
    
    // Initial load data
    loadData(); 

    // Event listener
    if (addBtn) {
        addBtn.addEventListener('click', addTodo);
    } else {
        console.error("Elemen 'add-btn' tidak ditemukan.");
    }
});