
let ws = null;
let reconnectTimeout = null;

const elements = {
    authSection: document.getElementById('authSection'),
    registerSection: document.getElementById('registerSection'),
    filesSection: document.getElementById('filesSection'),
    loginForm: document.getElementById('loginForm'),
    registerForm: document.getElementById('registerForm'),
    showRegister: document.getElementById('showRegister'),
    showLogin: document.getElementById('showLogin'),
    logoutBtn: document.getElementById('logoutBtn'),
    authMessage: document.getElementById('authMessage'),
    currentUser: document.getElementById('currentUser'),
    filesGrid: document.getElementById('filesGrid'),
    wsStatus: document.getElementById('wsStatus'),
    wsDot: document.getElementById('wsDot')
};


elements.showRegister?.addEventListener('click', () => {
    elements.authSection.style.display = 'none';
    elements.registerSection.style.display = 'block';
});

elements.showLogin?.addEventListener('click', () => {
    elements.registerSection.style.display = 'none';
    elements.authSection.style.display = 'block';
});

elements.registerForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('registerUsername').value;
    const password = document.getElementById('registerPassword').value;

    try {
        const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (response.ok) {
            showMessage(elements.authMessage, data.message, 'success');
            setTimeout(() => {
                elements.registerSection.style.display = 'none';
                elements.authSection.style.display = 'block';
            }, 1500);
        } else {
            showMessage(elements.authMessage, data.error, 'error');
        }
    } catch (error) {
        showMessage(elements.authMessage, 'Error de conexión', 'error');
    }
});

elements.loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;

    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (response.ok) {
            elements.currentUser.textContent = data.username;
            elements.authSection.style.display = 'none';
            elements.filesSection.classList.add('active');
            initWebSocket();
            loadFiles();
        } else {
            showMessage(elements.authMessage, data.error, 'error');
        }
    } catch (error) {
        showMessage(elements.authMessage, 'Error de conexión', 'error');
    }
});

elements.logoutBtn?.addEventListener('click', async () => {
    try {
        await fetch('/api/auth/logout', {
            method: 'POST',
            credentials: 'include'
        });
        if (ws) ws.close();
        elements.filesSection.classList.remove('active');
        elements.authSection.style.display = 'block';
    } catch (error) {
        console.error('Error al cerrar sesión:', error);
    }
});

async function checkAuth() {
    try {
        const response = await fetch('/api/auth/status', {
            credentials: 'include'
        });
        if (response.ok) {
            const data = await response.json();
            elements.currentUser.textContent = data.username;
            elements.authSection.style.display = 'none';
            elements.filesSection.classList.add('active');
            initWebSocket();
            loadFiles();
        }
    } catch (error) {
        console.log('No autenticado');
    }
}


function initWebSocket() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}`;
    
    ws = new WebSocket(wsUrl);

    ws.onopen = () => {
        console.log(' WebSocket conectado');
        elements.wsStatus.textContent = 'Conectado';
        elements.wsDot.classList.remove('disconnected');
    };

    ws.onmessage = (event) => {
        try {
            const data = JSON.parse(event.data);
            handleWebSocketMessage(data);
        } catch (error) {
            console.error('Error al procesar mensaje:', error);
        }
    };

    ws.onclose = () => {
        console.log(' WebSocket desconectado');
        elements.wsStatus.textContent = 'Desconectado';
        elements.wsDot.classList.add('disconnected');
        
        // Reconectar después de 3 segundos
        reconnectTimeout = setTimeout(() => {
            if (elements.filesSection.classList.contains('active')) {
                initWebSocket();
            }
        }, 3000);
    };

    ws.onerror = (error) => {
        console.error('Error WebSocket:', error);
    };
}

function handleWebSocketMessage(data) {
    switch (data.type) {
        case 'NEW_FILE':
            showToast(`Nuevo archivo recibido: ${data.file.originalName}`, 'success');
            loadFiles();
            break;
        case 'FILE_DELETED':
            showToast('Archivo eliminado', 'success');
            loadFiles();
            break;
        default:
            console.log('Mensaje WebSocket:', data);
    }
}

async function loadFiles() {
    try {
        const response = await fetch('/api/files', {
            credentials: 'include'
        });
        const data = await response.json();
        renderFiles(data.files);
    } catch (error) {
        console.error('Error al cargar archivos:', error);
    }
}

function renderFiles(files) {
    if (!files || files.length === 0) {
        elements.filesGrid.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon"></div>
                <p>No hay archivos recibidos</p>
                <p style="font-size: 0.9rem; margin-top: 0.5rem;">Los archivos descifrados aparecerán aquí</p>
            </div>
        `;
        return;
    }

    elements.filesGrid.innerHTML = files.map(file => `
        <div class="file-card">
            <div class="file-header">
                <div class="file-icon"></div>
                <div>
                    <div class="file-name">${escapeHtml(file.originalName)}</div>
                </div>
            </div>
            <div class="file-meta">
                <span> ${formatBytes(file.size)}</span>
                <span> ${escapeHtml(file.sender)}</span>
            </div>
            <div class="file-meta">
                <span>${formatDate(file.receivedAt)}</span>
            </div>
            <div class="file-actions">
                <button class="btn btn-download" onclick="downloadFile(${file.id}, '${escapeHtml(file.originalName)}')">
                    ⬇ Descargar
                </button>
                <button class="btn btn-delete" onclick="deleteFile(${file.id})">
                     Eliminar
                </button>
            </div>
        </div>
    `).join('');
}

async function downloadFile(id, name) {
    try {
        const response = await fetch(`/api/files/${id}/download`, {
            credentials: 'include'
        });
        
        if (!response.ok) throw new Error('Error al descargar');
        
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = name;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        
        showToast('Archivo descargado', 'success');
    } catch (error) {
        showToast('Error al descargar archivo', 'error');
    }
}

async function deleteFile(id) {
    if (!confirm('¿Eliminar este archivo?')) return;
    
    try {
        const response = await fetch(`/api/files/${id}`, {
            method: 'DELETE',
            credentials: 'include'
        });
        
        if (response.ok) {
            showToast('Archivo eliminado', 'success');
            loadFiles();
        } else {
            throw new Error('Error al eliminar');
        }
    } catch (error) {
        showToast('Error al eliminar archivo', 'error');
    }
}


function showMessage(element, text, type) {
    element.textContent = text;
    element.className = `message ${type} active`;
}

function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString('es-ES', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

window.downloadFile = downloadFile;
window.deleteFile = deleteFile;

checkAuth();
