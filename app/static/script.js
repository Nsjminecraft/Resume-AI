// DOM Elements
const resumeFile = document.getElementById('resumeFile');
const resumeDisplay = document.getElementById('resumeDisplay');
const resumeContent = document.getElementById('resumeContent');
const clearResumeBtn = document.getElementById('clearResume');
const questionInput = document.getElementById('questionInput');
const askButton = document.getElementById('askButton');
const messagesContainer = document.getElementById('messagesContainer');
const uploadArea = document.querySelector('.upload-area');

let resumeUploaded = false;

// File Upload Handler
resumeFile.addEventListener('change', handleFileUpload);
uploadArea.addEventListener('dragover', handleDragOver);
uploadArea.addEventListener('dragleave', handleDragLeave);
uploadArea.addEventListener('drop', handleDrop);
clearResumeBtn.addEventListener('click', clearResume);
askButton.addEventListener('click', askQuestion);
questionInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !askButton.disabled) {
        askQuestion();
    }
});

function handleDragOver(e) {
    e.preventDefault();
    e.stopPropagation();
    uploadArea.style.borderColor = '#ec4899';
    uploadArea.style.background = 'linear-gradient(135deg, rgba(99, 102, 241, 0.15) 0%, rgba(236, 72, 153, 0.15) 100%)';
    uploadArea.style.transform = 'scale(1.02)';
}

function handleDragLeave(e) {
    e.preventDefault();
    e.stopPropagation();
    uploadArea.style.borderColor = '#6366f1';
    uploadArea.style.background = 'linear-gradient(135deg, rgba(99, 102, 241, 0.05) 0%, rgba(236, 72, 153, 0.05) 100%)';
    uploadArea.style.transform = 'scale(1)';
}

function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    uploadArea.style.borderColor = '#6366f1';
    uploadArea.style.background = 'linear-gradient(135deg, rgba(99, 102, 241, 0.05) 0%, rgba(236, 72, 153, 0.05) 100%)';
    uploadArea.style.transform = 'scale(1)';
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        resumeFile.files = files;
        handleFileUpload();
    }
}

function handleFileUpload() {
    const file = resumeFile.files[0];
    
    if (!file) return;
    
    // Check file type
    if (!file.name.endsWith('.txt') && !file.name.endsWith('.pdf')) {
        showErrorMessage('❌ Please upload a text or PDF file');
        return;
    }

    // Check file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
        showErrorMessage('❌ File size must be less than 10MB');
        return;
    }
    
    const formData = new FormData();
    formData.append('resume', file);
    
    showLoadingMessage('📥 Uploading resume...');
    
    fetch('/api/upload-resume', {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.error) {
            showErrorMessage('❌ ' + data.error);
        } else {
            displayResume(data.content, file.name);
            showSuccessMessage('✅ Resume uploaded successfully! Ready to answer questions.');
            resumeUploaded = true;
            enableQA();
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showErrorMessage('❌ Failed to upload resume. Please try again.');
    });
}

function displayResume(content, fileName) {
    resumeContent.textContent = content;
    resumeDisplay.style.display = 'block';
    messagesContainer.innerHTML = '';
    
    // Update clear button text to show file info
    clearResumeBtn.textContent = '🗑️ Clear & Upload New';
}

function clearResume() {
    resumeFile.value = '';
    resumeDisplay.style.display = 'none';
    resumeUploaded = false;
    disableQA();
    messagesContainer.innerHTML = '<div class="message info"><div class="info-message">👆 Upload a resume to start asking questions</div></div>';
}

function enableQA() {
    questionInput.disabled = false;
    askButton.disabled = false;
    questionInput.focus();
}

function disableQA() {
    questionInput.disabled = true;
    askButton.disabled = true;
}

function askQuestion() {
    const question = questionInput.value.trim();
    
    if (!question) {
        questionInput.focus();
        return;
    }
    
    if (!resumeUploaded) {
        showErrorMessage('❌ Please upload a resume first');
        return;
    }
    
    // Clear previous info message
    const infoMsg = messagesContainer.querySelector('.info');
    if (infoMsg) {
        infoMsg.remove();
    }
    
    // Add user message
    addMessage('You', question, 'user');
    questionInput.value = '';
    
    // Show loading message
    const loadingId = showLoadingMessage('🤖 AI is thinking...');
    
    // Disable input while processing
    questionInput.disabled = true;
    askButton.disabled = true;
    
    fetch('/api/ask-question', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ question: question })
    })
    .then(response => response.json())
    .then(data => {
        // Remove loading message
        const loadingMsg = document.getElementById(loadingId);
        if (loadingMsg) {
            loadingMsg.remove();
        }
        
        if (data.error) {
            showErrorMessage('❌ ' + data.error);
        } else {
            addMessage('AI Assistant', data.answer, 'assistant');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        const loadingMsg = document.getElementById(loadingId);
        if (loadingMsg) {
            loadingMsg.remove();
        }
        showErrorMessage('❌ Failed to get response. Please try again.');
    })
    .finally(() => {
        // Re-enable input
        questionInput.disabled = false;
        askButton.disabled = false;
        questionInput.focus();
    });
}

function addMessage(sender, text, type) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    
    const labelDiv = document.createElement('div');
    labelDiv.className = 'message-label';
    labelDiv.textContent = sender;
    
    const textDiv = document.createElement('div');
    textDiv.textContent = text;
    
    messageDiv.appendChild(labelDiv);
    messageDiv.appendChild(textDiv);
    messagesContainer.appendChild(messageDiv);
    
    // Scroll to bottom
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function showErrorMessage(text) {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message error';
    messageDiv.textContent = text;
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function showSuccessMessage(text) {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message info';
    messageDiv.textContent = text;
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function showLoadingMessage(text) {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message info';
    messageDiv.id = 'loading-' + Date.now();
    
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'loading';
    
    const loaderDiv = document.createElement('div');
    loaderDiv.className = 'loader';
    
    const textSpan = document.createElement('span');
    textSpan.textContent = text;
    
    loadingDiv.appendChild(loaderDiv);
    loadingDiv.appendChild(textSpan);
    messageDiv.appendChild(loadingDiv);
    
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    
    return messageDiv.id;
}

// Initialize
disableQA();
