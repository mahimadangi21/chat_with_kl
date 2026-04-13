# 🤖 Internal Training Center Chatbot

A **RAG-powered (Retrieval-Augmented Generation)** chatbot that lets trainees ask questions about courses, schedules, and policies by uploading PDF or TXT documents. Built with **FastAPI + LangChain + FAISS + Google Gemini** on the backend and **React + Vite + Tailwind CSS** on the frontend.

---

## ✨ Features

- 📄 **Document ingestion** — Upload PDF or TXT training documents
- 🔍 **Semantic search** — FAISS vector store with Google Generative AI embeddings
- 🤖 **AI answers** — Gemini 1.5 Flash generates contextual responses
- 🌐 **Multilingual** — English, Hindi (हिंदी), and Hinglish support with auto-translation
- 🎙️ **Voice input** — Browser-native Web Speech API (no third-party library)
- 🌙 **Dark / Light mode** — System preference aware with manual toggle
- 💾 **Persistent index** — FAISS index saved on disk, survives restarts
- 📜 **Session history** — Per-session conversation tracking

---

## 🛠️ Tech Stack

| Layer     | Technology                                          |
|-----------|-----------------------------------------------------|
| Backend   | Python 3.11, FastAPI, LangChain, FAISS, Gemini API  |
| Embeddings| Google `embedding-001` via `langchain-google-genai` |
| LLM       | Google `gemini-1.5-flash`                           |
| Frontend  | React 18, Vite, Tailwind CSS, Axios                 |
| Voice     | Web Speech API (browser-native)                     |

---

## 🚀 Quick Start

### Prerequisites

- Python 3.11+
- Node.js 18+
- A **free** Google Gemini API key — get one at [aistudio.google.com](https://aistudio.google.com/)

---

### Backend Setup

```bash
# 1. Navigate to the backend directory
cd training-chatbot/backend

# 2. Create and activate a virtual environment
python -m venv venv

# Windows
venv\Scripts\activate

# macOS/Linux
source venv/bin/activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Configure your API key
copy .env.example .env          # Windows
# cp .env.example .env          # macOS/Linux

# Edit .env and paste your Gemini API key:
# GEMINI_API_KEY=AIza...your_key_here

# 5. Start the backend server
python main.py
# OR with uvicorn directly:
# uvicorn main:app --reload --port 8000
```

The backend will be running at **http://localhost:8000**  
Interactive API docs available at **http://localhost:8000/docs**

---

### Frontend Setup

```bash
# 1. Navigate to the frontend directory
cd training-chatbot/frontend

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

The frontend will open at **http://localhost:5173**

---

## 🔑 How to Get a Free Gemini API Key

1. Visit [https://aistudio.google.com/](https://aistudio.google.com/)
2. Sign in with your Google account
3. Click **"Get API key"** → **"Create API key in new project"**
4. Copy the key and paste it into `backend/.env`:
   ```
   GEMINI_API_KEY=AIza...your_key_here
   ```

The free tier includes generous quotas sufficient for development and testing.

---

## 📤 How to Ingest Documents

### Via the UI (recommended)
1. Open the app at [http://localhost:5173](http://localhost:5173)
2. Use the **sidebar → Upload Documents** panel
3. Drag and drop a **PDF or TXT** file, or click to browse
4. Wait for the green ✅ **"Indexed successfully"** confirmation
5. Start chatting!

### Via the API directly
```bash
curl -X POST http://localhost:8000/api/ingest \
  -F "file=@/path/to/your/training_manual.pdf"
```

---

## 📡 API Documentation

### Health Check
```
GET /api/health
```
**Response:**
```json
{ "success": true, "data": { "status": "healthy", "version": "1.0.0" }, "error": null }
```

---

### Ingest Document
```
POST /api/ingest
Content-Type: multipart/form-data
Body: file (PDF or TXT)
```
**Response:**
```json
{
  "success": true,
  "data": {
    "message": "Indexed successfully",
    "filename": "training_manual.pdf",
    "chunks": 47
  },
  "error": null
}
```

---

### Send Chat Message
```
POST /api/chat
Content-Type: application/json
```
**Request body:**
```json
{
  "message": "What courses are available for new trainees?",
  "session_id": "550e8400-e29b-41d4-a716-446655440000",
  "language": "en"
}
```
**Supported language values:** `"en"` | `"hi"` | `"hinglish"`

**Response:**
```json
{
  "success": true,
  "data": {
    "answer": "Based on the training documents, the following courses are available...",
    "sources": ["training_manual.pdf"],
    "session_id": "550e8400-e29b-41d4-a716-446655440000"
  },
  "error": null
}
```

---

### Get Chat History
```
GET /api/history/{session_id}
```
**Response:**
```json
{
  "success": true,
  "data": [
    { "role": "user", "content": "What courses are available?", "timestamp": "2024-01-15T10:30:00Z" },
    { "role": "assistant", "content": "The following courses are available...", "timestamp": "2024-01-15T10:30:05Z" }
  ],
  "error": null
}
```

---

## 📁 Folder Structure

```
training-chatbot/
├── backend/
│   ├── main.py               ← FastAPI app entry point, CORS, startup
│   ├── config.py             ← All settings (API key, paths, RAG params)
│   ├── requirements.txt      ← Python dependencies (pinned versions)
│   ├── .env.example          ← Environment template — copy to .env
│   ├── routes/
│   │   ├── chat.py           ← POST /api/chat — RAG + session storage
│   │   ├── ingest.py         ← POST /api/ingest — file upload & indexing
│   │   └── history.py        ← GET /api/history/{session_id}
│   ├── services/
│   │   ├── rag_service.py    ← Document loading, FAISS, Gemini calls
│   │   ├── embeddings.py     ← GoogleGenerativeAIEmbeddings wrapper
│   │   └── language_service.py ← Language detection + Hindi translation
│   ├── models/
│   │   └── schemas.py        ← Pydantic v2 request/response models
│   ├── vector_store/         ← FAISS index persisted here (auto-created)
│   └── uploads/              ← Uploaded files stored here (auto-created)
│
├── frontend/
│   ├── index.html            ← HTML entry point with Inter font
│   ├── package.json          ← Node dependencies
│   ├── vite.config.js        ← Vite build configuration
│   ├── tailwind.config.js    ← Tailwind with custom colors & animations
│   ├── postcss.config.js     ← PostCSS for Tailwind processing
│   └── src/
│       ├── main.jsx          ← React app bootstrap
│       ├── App.jsx           ← Root layout: sidebar + chat + dark mode
│       ├── index.css         ← Global styles & Tailwind directives
│       ├── components/
│       │   ├── ChatWindow.jsx    ← Message list, auto-scroll, typing dots
│       │   ├── MessageBubble.jsx ← User/bot bubbles with Markdown + sources
│       │   ├── InputBar.jsx      ← Text input + Voice (Web Speech API)
│       │   ├── FileUpload.jsx    ← Drag-and-drop upload with history
│       │   └── LanguageToggle.jsx ← EN / हिंदी / Hinglish switcher
│       └── services/
│           └── api.js        ← Axios client for all backend calls
│
└── README.md                 ← This file
```

---

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| `GEMINI_API_KEY not set` | Create a `.env` file in `backend/` with your key |
| `faiss-cpu` install fails on Windows | Run `pip install faiss-cpu --prefer-binary` |
| Voice input not working | Use Chrome or Edge; grant microphone permission |
| CORS error in browser | Ensure backend is running on port 8000 |
| `Please upload training documents first` | Upload a PDF/TXT file before chatting |
| Slow first response | Normal — embeddings call warms up on first request |

---

## 📄 License

MIT — for internal use at the Training Center.
