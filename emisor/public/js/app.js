
let selectedFile = null;

const elements = {
    authSection: document.getElementById('authSection'),
    registerSection: document.getElementById('registerSection'),
    uploadSection: document.getElementById('uploadSection'),
    
    loginForm: document.getElementById('loginForm'),
    registerForm: document.getElementById('registerForm'),
    
    showRegister: document.getElementById('showRegister'),
    showLogin: document.getElementById('showLogin'),
    logoutBtn: document.getElementById('logoutBtn'),
    sendBtn: document.getElementById('sendBtn'),
    
    dropZone: document.getElementById('dropZone'),
    fileInput: document.getElementById('fileInput'),
    fileInfo: document.getElementById('fileInfo'),
    
    authMessage: document.getElementById('authMessage'),
    resultMessage: document.getElementById('resultMessage'),
    encryptionProcess: document.getElementById('encryptionProcess'),
    currentUser: document.getElementById('currentUser')
};

elements.showRegister.addEventListener('click', () => {
    elements.authSection.style.display = 'none';
    elements.registerSection.style.display = 'block';
});

elements.showLogin.addEventListener('click', () => {
    elements.registerSection.style.display = 'none';
    elements.authSection.style.display = 'block';
});

elements.registerForm.addEventListener('submit', async (e) => {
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

elements.loginForm.addEventListener('submit', async (e) => {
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
            elements.uploadSection.classList.add('active');
        } else {
            showMessage(elements.authMessage, data.error, 'error');
        }
    } catch (error) {
        showMessage(elements.authMessage, 'Error de conexión', 'error');
    }
});

elements.logoutBtn.addEventListener('click', async () => {
    try {
        await fetch('/api/auth/logout', {
            method: 'POST',
            credentials: 'include'
        });
        elements.uploadSection.classList.remove('active');
        elements.authSection.style.display = 'block';
        resetFileUpload();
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
            elements.uploadSection.classList.add('active');
        }
    } catch (error) {
        console.log('No autenticado');
    }
}

elements.dropZone.addEventListener('click', () => elements.fileInput.click());

elements.dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    elements.dropZone.classList.add('dragover');
});

elements.dropZone.addEventListener('dragleave', () => {
    elements.dropZone.classList.remove('dragover');
});

elements.dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    elements.dropZone.classList.remove('dragover');
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        handleFile(files[0]);
    }
});

elements.fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        handleFile(e.target.files[0]);
    }
});

function handleFile(file) {
    selectedFile = file;
    document.getElementById('fileName').textContent = ` ${file.name}`;
    document.getElementById('fileSize').textContent = `Tamaño: ${formatBytes(file.size)}`;
    elements.fileInfo.classList.add('active');
    elements.sendBtn.style.display = 'block';
    elements.resultMessage.classList.remove('active');
}

elements.sendBtn.addEventListener('click', async () => {
    if (!selectedFile) return;

    const formData = new FormData();
    formData.append('file', selectedFile);

    elements.sendBtn.disabled = true;
    elements.sendBtn.textContent = 'Procesando...';
    elements.encryptionProcess.classList.add('active');
    elements.resultMessage.classList.remove('active');

    const steps = ['step1', 'step2', 'step3'];
    for (let i = 0; i < steps.length; i++) {
        const step = document.getElementById(steps[i]);
        step.classList.add('active');
        await new Promise(resolve => setTimeout(resolve, 800));
        step.classList.remove('active');
        step.classList.add('completed');
    }

    try {
        const response = await fetch('/api/upload-and-send', {
            method: 'POST',
            credentials: 'include',
            body: formData
        });

        const data = await response.json();

        if (response.ok) {
            showMessage(elements.resultMessage, ` ${data.message}`, 'success');
            // Reset después de 3 segundos
            setTimeout(() => {
                resetFileUpload();
                steps.forEach(id => {
                    document.getElementById(id).classList.remove('completed');
                });
            }, 3000);
        } else {
            showMessage(elements.resultMessage, ` ${data.error}`, 'error');
        }
    } catch (error) {
        showMessage(elements.resultMessage, ' Error al enviar archivo', 'error');
    } finally {
        elements.sendBtn.disabled = false;
        elements.sendBtn.textContent = 'Cifrar y Enviar Archivo';
    }
});


function showMessage(element, text, type) {
    element.textContent = text;
    element.className = `message ${type} active`;
}

function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

function resetFileUpload() {
    selectedFile = null;
    elements.fileInfo.classList.remove('active');
    elements.sendBtn.style.display = 'none';
    elements.encryptionProcess.classList.remove('active');
    elements.resultMessage.classList.remove('active');
}

checkAuth();
