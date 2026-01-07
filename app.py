from flask import Flask, render_template, request, jsonify
import requests
import json
import io
from pathlib import Path
import subprocess
import os

# Import file handling libraries
try:
    from PyPDF2 import PdfReader
except ImportError:
    PdfReader = None

try:
    from docx import Document
except ImportError:
    Document = None

app = Flask(__name__)

# Ollama API endpoint
OLLAMA_API = "http://localhost:11434/api/generate"

# Store resume content
resume_content = ""

# GPU Detection
def detect_gpu():
    """Detect available GPU (NVIDIA CUDA, AMD ROCm, or CPU)"""
    gpu_info = {
        'type': 'CPU',
        'name': 'CPU Only',
        'vram': 'System RAM'
    }
    
    try:
        # Try to detect NVIDIA GPU
        result = subprocess.run(['nvidia-smi', '--query-gpu=name,memory.total', '--format=csv,noheader'], 
                              capture_output=True, text=True, timeout=5)
        if result.returncode == 0 and result.stdout.strip():
            info = result.stdout.strip().split(',')
            gpu_info['type'] = 'NVIDIA'
            gpu_info['name'] = info[0].strip()
            gpu_info['vram'] = info[1].strip() if len(info) > 1 else 'Unknown'
            return gpu_info
    except Exception:
        pass
    
    try:
        # Try to detect AMD GPU
        result = subprocess.run(['rocm-smi', '--showproductname'], 
                              capture_output=True, text=True, timeout=5)
        if result.returncode == 0 and result.stdout.strip():
            gpu_info['type'] = 'AMD'
            gpu_info['name'] = 'AMD GPU (ROCm)'
            return gpu_info
    except Exception:
        pass
    
    return gpu_info

# Get GPU info on startup
GPU_INFO = detect_gpu()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/upload-resume', methods=['POST'])
def upload_resume():
    """Handle resume upload - supports multiple file formats"""
    global resume_content
    
    try:
        if 'resume' not in request.files:
            return jsonify({'error': 'No resume file provided'}), 400
        
        file = request.files['resume']
        
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        filename = file.filename.lower()
        file_data = file.read()
        content = None
        
        # Handle different file formats
        if filename.endswith('.txt'):
            content = extract_text_from_txt(file_data)
        elif filename.endswith('.pdf'):
            content = extract_text_from_pdf(file_data)
        elif filename.endswith('.docx'):
            content = extract_text_from_docx(file_data)
        elif filename.endswith('.doc'):
            content = extract_text_from_doc(file_data)
        elif filename.endswith('.rtf'):
            content = extract_text_from_rtf(file_data)
        else:
            return jsonify({'error': f'Unsupported file format: {Path(filename).suffix}. Supported formats: .txt, .pdf, .docx, .doc, .rtf'}), 400
        
        if content is None or content.strip() == '':
            return jsonify({'error': 'No text content found in file. Please ensure the file contains readable text'}), 400
        
        resume_content = content
        
        return jsonify({'message': 'Resume uploaded successfully', 'content': content}), 200
    
    except Exception as e:
        return jsonify({'error': f'Error processing file: {str(e)}'}), 500


def extract_text_from_txt(file_data):
    """Extract text from .txt file"""
    encodings = ['utf-8', 'utf-16', 'latin-1', 'cp1252', 'iso-8859-1']
    
    for encoding in encodings:
        try:
            return file_data.decode(encoding)
        except (UnicodeDecodeError, AttributeError):
            continue
    
    return None


def extract_text_from_pdf(file_data):
    """Extract text from PDF file"""
    if PdfReader is None:
        return "PDF support not available. Please install PyPDF2: pip install PyPDF2"
    
    try:
        pdf_file = io.BytesIO(file_data)
        pdf_reader = PdfReader(pdf_file)
        text = ""
        
        for page in pdf_reader.pages:
            text += page.extract_text() + "\n"
        
        return text if text.strip() else None
    except Exception as e:
        return None


def extract_text_from_docx(file_data):
    """Extract text from .docx file"""
    if Document is None:
        return "DOCX support not available. Please install python-docx: pip install python-docx"
    
    try:
        docx_file = io.BytesIO(file_data)
        doc = Document(docx_file)
        text = ""
        
        for para in doc.paragraphs:
            if para.text.strip():
                text += para.text + "\n"
        
        # Extract text from tables
        for table in doc.tables:
            for row in table.rows:
                for cell in row.cells:
                    if cell.text.strip():
                        text += cell.text + "\n"
        
        return text if text.strip() else None
    except Exception as e:
        return None


def extract_text_from_doc(file_data):
    """Extract text from .doc file"""
    try:
        # Try using python-docx (works for some older .doc files)
        if Document:
            docx_file = io.BytesIO(file_data)
            doc = Document(docx_file)
            text = ""
            
            for para in doc.paragraphs:
                if para.text.strip():
                    text += para.text + "\n"
            
            return text if text.strip() else None
    except:
        pass
    
    # Fallback: try to extract as text with encoding
    return extract_text_from_txt(file_data)


def extract_text_from_rtf(file_data):
    """Extract text from .rtf file"""
    try:
        # Decode RTF and extract plain text
        text = file_data.decode('utf-8', errors='ignore')
        
        # Simple RTF text extraction - removes RTF formatting
        import re
        # Remove RTF control words and groups
        text = re.sub(r'\\[a-z]+\d*\s?', '', text)
        text = re.sub(r'[{}]', '', text)
        text = re.sub(r'\n\s*\n', '\n', text)
        
        return text if text.strip() else None
    except Exception as e:
        return None

@app.route('/api/ask-question', methods=['POST'])
def ask_question():
    """Handle question about resume"""
    global resume_content
    
    try:
        data = request.get_json()
        question = data.get('question', '')
        
        if not question:
            return jsonify({'error': 'No question provided'}), 400
        
        if not resume_content:
            return jsonify({'error': 'Please upload a resume first'}), 400
        
        # Prepare the prompt with strict instructions to avoid hallucination
        prompt = f"""You are a helpful assistant analyzing a resume. IMPORTANT: Only use information explicitly stated in the resume. Do NOT make assumptions, infer, or guess about information not provided. If information is not in the resume, say "This information is not provided in the resume."

Resume Content:
{resume_content}

User Question: {question}

Instructions:
- ONLY answer based on what is explicitly written in the resume
- Do NOT guess, infer, or make assumptions about age, location, or other details
- If the resume doesn't mention something, clearly state it's not provided
- Be direct and factual
- Keep answers concise and relevant

Answer:"""
        
        # Call Ollama API
        response = requests.post(
            OLLAMA_API,
            json={
                'model': 'llama3.2',
                'prompt': prompt,
                'stream': False,
                'temperature': 0.3  # Lower temperature for more factual responses
            }
        )
        
        if response.status_code != 200:
            return jsonify({'error': 'Error calling Ollama API'}), 500
        
        result = response.json()
        answer = result.get('response', 'No response generated')
        
        return jsonify({'answer': answer}), 200
    
    except requests.exceptions.ConnectionError:
        return jsonify({'error': 'Cannot connect to Ollama. Make sure Ollama is running on localhost:11434'}), 500
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/get-resume', methods=['GET'])
def get_resume():
    """Get current resume content"""
    return jsonify({'content': resume_content}), 200

@app.route('/api/gpu-info', methods=['GET'])
def get_gpu_info():
    """Get GPU information"""
    return jsonify({
        'gpu_type': GPU_INFO['type'],
        'gpu_name': GPU_INFO['name'],
        'gpu_vram': GPU_INFO['vram']
    }), 200

if __name__ == '__main__':
    app.run(debug=True, host='localhost', port=5000)
