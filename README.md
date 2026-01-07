# Resume AI Assistant

A Flask web application that allows you to upload your resume and ask questions about it using Ollama's llama3.2 model running locally. Features automatic GPU detection (NVIDIA CUDA, AMD ROCm) for optimal performance.

## Features

- 📄 Upload resume in multiple formats (.txt, .pdf, .docx, .doc, .rtf)
- 🤖 Ask intelligent questions about your resume
- 💬 Get smart answers powered by llama3.2
- 🎨 Beautiful, responsive UI
- 📱 Mobile-friendly design
- 🚀 **Automatic GPU detection** - Uses NVIDIA CUDA, AMD ROCm, or CPU
- 🔒 **Privacy First** - Everything runs locally, no data sent to external servers
- ⚡ **Optimized Prompts** - Accurate answers without hallucination

## Requirements

- Python 3.8+
- Flask
- Requests
- PyPDF2 (for PDF support)
- python-docx (for Word support)
- Ollama (running with llama3.2 model)
- Optional: nvidia-utils or rocm-smi (for GPU detection)

## Installation

1. **Clone or download the project**
   ```bash
   cd "Resume AI"
   ```

2. **Install Python dependencies**
   ```bash
   pip install -r requirements.txt
   ```

3. **Ensure Ollama is running**
   
   Before starting the Flask app, make sure Ollama is running with the llama3.2 model:
   ```bash
   ollama run llama3.2
   ```
   
   Ollama should be accessible at `http://localhost:11434`

## Running the Application

1. **Start the Flask application**
   ```bash
   python app.py
   ```

2. **Open your browser**
   
   Navigate to `http://localhost:5000`

3. **Upload your resume**
   
   Click on the upload area or drag and drop your resume (`.txt` file recommended)

4. **Ask questions**
   
   Type questions about your resume and get answers powered by llama3.2

## Project Structure

```
Resume AI/
├── app.py                      # Flask application
├── requirements.txt            # Python dependencies
├── README.md                   # This file
└── app/
    ├── templates/
    │   └── index.html         # Main HTML template
    └── static/
        ├── style.css          # Styling
        └── script.js          # Frontend JavaScript
```

## How It Works

1. **Resume Upload**: Your resume is sent to the Flask backend and stored in memory
2. **Question Processing**: When you ask a question, it's combined with your resume content
3. **Ollama Integration**: The prompt is sent to Ollama's llama3.2 model running locally
4. **Response**: The AI generates a contextual answer based on your resume
5. **GPU Acceleration**: Automatically detects and uses available GPU for faster processing

## GPU Acceleration

The application automatically detects and uses available GPU for faster processing:

### NVIDIA GPU (CUDA)
- Automatically detected if NVIDIA GPU drivers are installed
- Uses CUDA for acceleration
- Requires: NVIDIA GPU + CUDA drivers installed

### AMD GPU (ROCm)
- Automatically detected if AMD ROCm is installed
- Uses ROCm for acceleration
- Requires: AMD GPU + ROCm drivers installed

### CPU
- Falls back to CPU if no GPU is detected
- Slower than GPU but works on any system
- No internal GPUs (iGPU) are used - only dedicated GPUs

The GPU status is displayed in the footer of the application.

### POST `/api/upload-resume`
Upload a resume file

**Request**: Multipart form data with `resume` file
**Response**: 
```json
{
  "message": "Resume uploaded successfully",
  "content": "resume content..."
}
```

### POST `/api/ask-question`
Ask a question about the resume

**Request**:
```json
{
  "question": "What are your programming languages?"
}
```

**Response**:
```json
{
  "answer": "Based on the resume, the candidate has experience with..."
}
```

### GET `/api/get-resume`
Retrieve current resume content

**Response**:
```json
{
  "content": "resume content..."
}
```

### GET `/api/gpu-info`
Get GPU information and type

**Response**:
```json
{
  "gpu_type": "NVIDIA",
  "gpu_name": "NVIDIA GeForce RTX 3050",
  "gpu_vram": "4096 MB"
}
```

## Troubleshooting

### "Cannot connect to Ollama"
- Make sure Ollama is running: `ollama run llama3.2`
- Check that Ollama is accessible at `http://localhost:11434`

### File Upload Issues
- Ensure the file is a `.txt` file (`.pdf` support requires additional dependencies)
- Check file size (should be reasonable)

### Slow Responses
- llama3.2 can take a few seconds to generate responses depending on your hardware
- Consider using a more powerful machine or a smaller model

## Future Enhancements

- PDF file support
- Multiple resume storage
- Chat history
- Export results
- Different model selection
- Streaming responses

## License

This project is open source and available for personal use.
