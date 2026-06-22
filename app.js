const API_URL = 'http://localhost:8000';

document.addEventListener('DOMContentLoaded', () => {
    const dropZone = document.getElementById('drop-zone');
    const fileUpload = document.getElementById('file-upload');
    const uploadStatus = document.getElementById('upload-status');
    const docsList = document.getElementById('docs-list');
    
    const chatForm = document.getElementById('chat-form');
    const chatInput = document.getElementById('chat-input');
    const chatHistory = document.getElementById('chat-history');
    const sendBtn = document.getElementById('send-btn');

    let uploadedFiles = [];

    // Drag and drop handlers
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('dragover');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        if (e.dataTransfer.files.length > 0) {
            handleFileUpload(e.dataTransfer.files[0]);
        }
    });

    fileUpload.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleFileUpload(e.target.files[0]);
        }
    });

    async function handleFileUpload(file) {
        if (!file.name.endsWith('.txt')) {
            showUploadStatus('Only .txt files are supported.', 'error');
            return;
        }

        showUploadStatus('Uploading and processing...', 'info');
        
        const formData = new FormData();
        formData.append('file', file);

        try {
            const response = await fetch(`${API_URL}/upload`, {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.detail || 'Upload failed');
            }

            const data = await response.json();
            showUploadStatus(data.message, 'success');
            
            // Add to list
            if (!uploadedFiles.includes(file.name)) {
                uploadedFiles.push(file.name);
                updateDocsList();
            }
        } catch (error) {
            showUploadStatus(error.message, 'error');
        }
    }

    function showUploadStatus(message, type) {
        uploadStatus.textContent = message;
        uploadStatus.className = `upload-status ${type}`;
        uploadStatus.classList.remove('hidden');
        
        if (type === 'success' || type === 'error') {
            setTimeout(() => {
                uploadStatus.classList.add('hidden');
            }, 5000);
        }
    }

    function updateDocsList() {
        if (uploadedFiles.length === 0) return;
        
        docsList.innerHTML = '';
        uploadedFiles.forEach(file => {
            const li = document.createElement('li');
            li.innerHTML = `<i class="fa-solid fa-file-lines"></i> ${file}`;
            docsList.appendChild(li);
        });
    }

    // Chat functionality
    chatForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const message = chatInput.value.trim();
        if (!message) return;

        // Add user message
        appendMessage('user', message);
        chatInput.value = '';
        chatInput.focus();
        
        // Show typing indicator
        const typingId = showTypingIndicator();
        sendBtn.disabled = true;

        try {
            const response = await fetch(`${API_URL}/chat`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ message })
            });

            if (!response.ok) {
                throw new Error('Failed to get answer');
            }

            const data = await response.json();
            removeTypingIndicator(typingId);
            appendMessage('bot', data.answer);
        } catch (error) {
            removeTypingIndicator(typingId);
            appendMessage('system', `Error: ${error.message}`);
        } finally {
            sendBtn.disabled = false;
        }
    });

    function appendMessage(sender, text) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${sender}-message`;

        let icon = sender === 'user' ? 'fa-user' : (sender === 'bot' ? 'fa-robot' : 'fa-triangle-exclamation');
        
        msgDiv.innerHTML = `
            <div class="avatar"><i class="fa-solid ${icon}"></i></div>
            <div class="message-content">${escapeHTML(text)}</div>
        `;

        chatHistory.appendChild(msgDiv);
        scrollToBottom();
    }

    function showTypingIndicator() {
        const id = 'typing-' + Date.now();
        const msgDiv = document.createElement('div');
        msgDiv.className = `message bot-message`;
        msgDiv.id = id;
        
        msgDiv.innerHTML = `
            <div class="avatar"><i class="fa-solid fa-robot"></i></div>
            <div class="typing-indicator">
                <span></span><span></span><span></span>
            </div>
        `;
        
        chatHistory.appendChild(msgDiv);
        scrollToBottom();
        return id;
    }

    function removeTypingIndicator(id) {
        const el = document.getElementById(id);
        if (el) el.remove();
    }

    function scrollToBottom() {
        chatHistory.scrollTop = chatHistory.scrollHeight;
    }

    function escapeHTML(str) {
        return str.replace(/[&<>'"]/g, 
            tag => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                "'": '&#39;',
                '"': '&quot;'
            }[tag] || tag)
        );
    }
});
