// DOM Elements
const resumeFile = document.getElementById('resumeFile');
const resumeIndicator = document.getElementById('resumeIndicator');
const resumeFilename = document.getElementById('resumeFilename');
const viewResumeBtn = document.getElementById('viewResume');
const clearResumeBtn = document.getElementById('clearResume');
const questionInput = document.getElementById('questionInput');
const askButton = document.getElementById('askButton');
const messagesContainer = document.getElementById('messagesContainer');
const uploadArea = document.querySelector('.upload-area');
const resumeModal = document.getElementById('resumeModal');
const resumeModalContent = document.getElementById('resumeModalContent');
const closeModalBtn = document.getElementById('closeModal');

let resumeUploaded = false;
let resumeContent = "";

// File Upload Handler
resumeFile.addEventListener('change', handleFileUpload);
uploadArea.addEventListener('dragover', handleDragOver);
uploadArea.addEventListener('dragleave', handleDragLeave);
uploadArea.addEventListener('drop', handleDrop);
clearResumeBtn.addEventListener('click', clearResume);
viewResumeBtn.addEventListener('click', viewResume);
closeModalBtn.addEventListener('click', closeModal);
resumeModal.addEventListener('click', closeModalOnBackdrop);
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
    const supportedFormats = ['.txt', '.pdf', '.docx', '.doc', '.rtf'];
    const fileExt = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
    
    if (!supportedFormats.includes(fileExt)) {
        showErrorMessage('❌ Unsupported file format. Supported: .txt, .pdf, .docx, .doc, .rtf');
        return;
    }

    // Check file size (max 50MB for larger files like PDFs)
    if (file.size > 50 * 1024 * 1024) {
        showErrorMessage('❌ File size must be less than 50MB');
        return;
    }
    
    const formData = new FormData();
    formData.append('resume', file);
    
    showLoadingMessage('📥 Uploading and processing resume...');
    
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
    resumeContent = content;
    // Format the resume for better display in modal
    resumeModalContent.innerHTML = formatResumeForDisplay(content);
    resumeIndicator.style.display = 'block';
    resumeFilename.textContent = fileName;
    messagesContainer.innerHTML = '';
}

function clearResume() {
    resumeFile.value = '';
    resumeIndicator.style.display = 'none';
    resumeContent = '';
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

function formatResumeForDisplay(text) {
    // Split into lines
    let lines = text.split('\n');
    let html = '';
    let inList = false;
    
    const sectionKeywords = ['SKILLS', 'EXPERIENCE', 'EDUCATION', 'PROJECTS', 'TECHNICAL', 
                             'HACKATHONS', 'ACHIEVEMENTS', 'INTERESTS', 'AVAILABILITY', 
                             'CONTACT', 'SUMMARY', 'OBJECTIVE', 'CERTIFICATIONS', 'LANGUAGES',
                             'WORK', 'EMPLOYMENT', 'TRAINING', 'COURSES'];
    
    for (let i = 0; i < lines.length; i++) {
        let line = lines[i];
        
        // Skip empty lines but preserve spacing
        if (!line.trim()) {
            if (inList) {
                html += '</ul>';
                inList = false;
            }
            html += '<p></p>';
            continue;
        }
        
        // Check if line is a section header (all caps or contains section keywords)
        const isSectionHeader = line.trim() === line.trim().toUpperCase() && 
                               line.trim().length > 2 &&
                               !line.trim().match(/^[\d\s\-]+$/) &&
                               sectionKeywords.some(kw => line.toUpperCase().includes(kw));
        
        if (isSectionHeader) {
            if (inList) {
                html += '</ul>';
                inList = false;
            }
            html += `<h2>${line.trim()}</h2>`;
            continue;
        }
        
        // Check if line looks like a name (title case, usually at the beginning)
        if (i === 0 && line.trim().length > 3 && line.match(/^[A-Z][a-z\s]+$/)) {
            html += `<h1>${line.trim()}</h1>`;
            continue;
        }
        
        // Handle bullet points and list items
        if (line.trim().startsWith('•') || 
            line.trim().startsWith('-') || 
            line.trim().startsWith('*') ||
            line.match(/^\s*\d+\.\s/)) {
            if (!inList) {
                html += '<ul>';
                inList = true;
            }
            const itemText = line.trim().replace(/^[•\-*]\s*/, '').replace(/^\d+\.\s*/, '');
            html += `<li>${itemText}</li>`;
        } else {
            if (inList) {
                html += '</ul>';
                inList = false;
            }
            // Regular paragraph
            html += `<p>${line.trim()}</p>`;
        }
    }
    
    if (inList) {
        html += '</ul>';
    }
    
    return html;
}

function formatAnswer(text) {
    // Convert markdown-like formatting to HTML for chat responses
    let lines = text.split('\n');
    let html = '';
    let inList = false;
    
    for (let line of lines) {
        // Skip empty lines
        if (!line.trim()) {
            if (inList) {
                html += '</ul>';
                inList = false;
            }
            html += '<p></p>';
            continue;
        }
        
        // Handle list items (bullets, dashes, numbers)
        if (line.trim().startsWith('•') || 
            line.trim().startsWith('-') || 
            line.trim().startsWith('*') ||
            line.match(/^\s*\d+\.\s/)) {
            if (!inList) {
                html += '<ul>';
                inList = true;
            }
            const itemText = line.trim().replace(/^[•\-*]\s*/, '').replace(/^\d+\.\s*/, '');
            html += `<li>${itemText}</li>`;
        } else {
            if (inList) {
                html += '</ul>';
                inList = false;
            }
            html += `<p>${line.trim()}</p>`;
        }
    }
    
    if (inList) {
        html += '</ul>';
    }
    
    return html;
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
    
    if (type === 'assistant') {
        // Format the answer for better readability
        textDiv.innerHTML = formatAnswer(text);
    } else {
        textDiv.textContent = text;
    }
    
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

function viewResume() {
    resumeModal.style.display = 'flex';
}

function closeModal() {
    resumeModal.style.display = 'none';
}

function closeModalOnBackdrop(e) {
    if (e.target === resumeModal) {
        closeModal();
    }
}

function formatResumeForDisplay(text) {
    // Split into lines
    let lines = text.split('\n');
    let html = '';
    let inList = false;
    
    const sectionKeywords = ['SKILLS', 'EXPERIENCE', 'EDUCATION', 'PROJECTS', 'TECHNICAL', 
                             'HACKATHONS', 'ACHIEVEMENTS', 'INTERESTS', 'AVAILABILITY', 
                             'CONTACT', 'SUMMARY', 'OBJECTIVE', 'CERTIFICATIONS', 'LANGUAGES',
                             'WORK', 'EMPLOYMENT', 'TRAINING', 'COURSES'];
    
    for (let i = 0; i < lines.length; i++) {
        let line = lines[i];
        
        // Skip empty lines but preserve spacing
        if (!line.trim()) {
            if (inList) {
                html += '</ul>';
                inList = false;
            }
            html += '<p></p>';
            continue;
        }
        
        // Check if line is a section header (all caps or contains section keywords)
        const isSectionHeader = line.trim() === line.trim().toUpperCase() && 
                               line.trim().length > 2 &&
                               !line.trim().match(/^[\d\s\-]+$/) &&
                               sectionKeywords.some(kw => line.toUpperCase().includes(kw));
        
        if (isSectionHeader) {
            if (inList) {
                html += '</ul>';
                inList = false;
            }
            html += `<h2>${line.trim()}</h2>`;
            continue;
        }
        
        // Check if line looks like a name (title case, usually at the beginning)
        if (i === 0 && line.trim().length > 3 && line.match(/^[A-Z][a-z\s]+$/)) {
            html += `<h1>${line.trim()}</h1>`;
            continue;
        }
        
        // Handle bullet points and list items
        if (line.trim().startsWith('•') || 
            line.trim().startsWith('-') || 
            line.trim().startsWith('*') ||
            line.match(/^\s*\d+\.\s/)) {
            if (!inList) {
                html += '<ul>';
                inList = true;
            }
            const itemText = line.trim().replace(/^[•\-*]\s*/, '').replace(/^\d+\.\s*/, '');
            html += `<li>${itemText}</li>`;
        } else {
            if (inList) {
                html += '</ul>';
                inList = false;
            }
            // Regular paragraph
            html += `<p>${line.trim()}</p>`;
        }
    }
    
    if (inList) {
        html += '</ul>';
    }
    
    return html;
}

// Initialize
disableQA();

// Fetch GPU info on page load
fetch('/api/gpu-info')
    .then(response => response.json())
    .then(data => {
        const gpuStatus = document.getElementById('gpuStatus');
        if (data.gpu_type === 'NVIDIA') {
            gpuStatus.textContent = `🚀 Running on NVIDIA GPU (CUDA): ${data.gpu_name} - ${data.gpu_vram}`;
        } else if (data.gpu_type === 'AMD') {
            gpuStatus.textContent = `🚀 Running on AMD GPU (ROCm): ${data.gpu_name}`;
        } else {
            gpuStatus.textContent = `💻 Running on CPU (no GPU detected)`;
        }
    })
    .catch(error => {
        console.log('Could not fetch GPU info:', error);
        document.getElementById('gpuStatus').textContent = '💻 GPU detection skipped';
    });