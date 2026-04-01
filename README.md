# 🎓 Personal RAG - Memory-Augmented Learning Assistant

A comprehensive **Retrieval-Augmented Generation (RAG)** system with personalized memory and metrics tracking for adaptive learning.

## 🌟 Features

### Core RAG Capabilities
- 📚 **Document Processing**: Upload PDF, TXT, Markdown files
- 🔍 **Semantic Search**: Vector embeddings with FAISS
- 🤖 **Intelligent Responses**: Groq LLM integration via Langchain
- 💾 **Vector Database**: Efficient similarity search

### Personalization & Memory
- 🧠 **User Memory**: Stores preferences and interaction history
- ⚙️ **Adaptive Preferences**: Explanation level, difficulty, learning style
- 📈 **Learning Progress**: Tracks topics and proficiency
- 🔄 **Context Awareness**: Uses past interactions for better responses

### Analytics & Metrics
- 📊 **Performance Dashboard**: Real-time metrics visualization
- 📉 **Retrieval Accuracy**: Measures quality of retrieved documents
- 📚 **Learning Progress Rate**: Tracks user advancement
- 👥 **Engagement Metrics**: User activity and topic coverage
- ⭐ **Feedback System**: User rating on response quality

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────┐
│              Frontend (React + Tailwind)        │
│  - Chat Interface                               │
│  - Document Manager                             │
│  - Preferences Sidebar                          │
│  - Analytics Dashboard                          │
└─────────────────────────────────────────────────┘
                      ↕
┌─────────────────────────────────────────────────┐
│         Backend (Express + Langchain)           │
├─────────────────────────────────────────────────┤
│ Document Processing         Vector Store (FAISS)│
│   ↓                              ↓               │
│ Chunking (300 tokens)    Embeddings (HF)       │
│ Token overlap (50)       Similarity Search     │
│                                                  │
│ Memory Layer              RAG Pipeline           │
│   ↓                          ↓                   │
│ User Prefs         Retrieved Context + Query   │
│ Interactions       ↓                            │
│ Progress           Groq LLM (Mixtral)          │
│ Feedback           Personalized Response       │
│                                                  │
│ Metrics Tracker & Analytics                    │
│   ↓                                             │
│ SQLite Database (Statistics & History)         │
└─────────────────────────────────────────────────┘
```

## 🚀 Quick Start

### Prerequisites
- Node.js 16+
- Groq API Key (get free at https://console.groq.com)
- Git

### Installation

1. **Clone and setup** (Windows):
```bash
setup.bat
```

Or (macOS/Linux):
```bash
bash setup.sh
```

2. **Configure Backend**:
```bash
cd backend
# Edit .env and add your GROQ_API_KEY
```

3. **Start Backend**:
```bash
cd backend
npm run dev
```

4. **Start Frontend** (new terminal):
```bash
cd frontend
npm start
```

## 📖 Usage

### 1. Initialize User
- Enter email (optional) on the login screen
- System creates personalized learning profile

### 2. Upload Documents
- Click "Documents" tab
- Upload PDF, TXT, or Markdown files
- Files are automatically chunked and indexed

### 3. Set Learning Preferences
- **Explanation Level**: Short, Medium, or Detailed
- **Knowledge Level**: Beginner, Intermediate, Advanced
- **Learning Style**: Step-by-step, Summary, Visual, Examples
- **Content Format**: Notes, Bullet Points, Code, Diagrams

### 4. Ask Questions
- Chat tab sends queries to RAG system
- Receives personalized responses based on preferences
- Rate responses with 1-5 stars (feedback mechanism)

### 5. Track Progress
- Analytics tab shows learning metrics
- Retrieval accuracy, progress rate, engagement
- Topic-wise coverage statistics

## 🔬 Experiments & Testing

Run the comprehensive experiment suite:

```bash
cd backend
node experiments.js
```

### Test Coverage
- ✓ User initialization
- ✓ Preferences management
- ✓ Metrics collection and aggregation
- ✓ Learning progress tracking
- ✓ Interaction history

### Experiment Results
The script generates:
- Retrieval accuracy scores
- Progress rates
- Engagement metrics
- User interaction statistics

## 📊 API Documentation

### Memory API
```
POST   /api/memory/init-user                  - Initialize user
POST   /api/memory/:userId/preferences        - Update preferences
GET    /api/memory/:userId/preferences        - Get preferences
GET    /api/memory/:userId/history            - Interaction history
GET    /api/memory/:userId/progress           - Learning progress
POST   /api/memory/:userId/progress           - Update progress
```

### RAG API
```
POST   /api/rag/query                         - Single query
POST   /api/rag/batch-query                   - Multiple queries
```

### Documents API
```
POST   /api/documents/upload                  - Upload file
GET    /api/documents/:userId                 - List documents
DELETE /api/documents/:userId/:documentId     - Delete document
```

### Metrics API
```
GET    /api/metrics/:userId/dashboard         - Full dashboard
GET    /api/metrics/:userId/retrieval-accuracy
GET    /api/metrics/:userId/engagement
POST   /api/metrics/:userId/record            - Record custom metric
```

## 🛠️ Technology Stack

### Backend
- **Express.js**: Web framework
- **Langchain**: LLM orchestration
- **Groq API**: LLM provider (Mixtral-8x7b)
- **FAISS**: Vector database
- **HuggingFace Embeddings**: Text embeddings
- **SQLite**: Persistent storage

### Frontend
- **React 18**: UI framework
- **Tailwind CSS**: Styling
- **Zustand**: State management
- **Recharts**: Analytics visualization
- **Axios**: HTTP client
- **React Markdown**: Response rendering

## 📁 Project Structure

```
personal-rag/
├── backend/
│   ├── src/
│   │   ├── modules/        (RAG, Memory, Metrics)
│   │   ├── routes/         (API endpoints)
│   │   ├── db/             (Database setup)
│   │   └── server.js       (Entry point)
│   ├── experiments.js      (Test suite)
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/     (React components)
│   │   ├── pages/          (Main app)
│   │   ├── store/          (Zustand store)
│   │   └── utils/          (API client)
│   ├── public/
│   └── package.json
├── documentation.md        (Project specs)
├── setup.sh / setup.bat    (Setup scripts)
└── README.md              (This file)
```

## 🎯 Key Metrics

The system tracks:
- **Retrieval Accuracy**: Quality of document retrieval (0-100%)
- **Progress Rate**: Learning advancement rate
- **Engagement Score**: User interaction frequency
- **Topic Coverage**: Diversity of learned topics
- **Response Quality**: User feedback ratings (1-5)

## 📈 Performance Considerations

- **Chunk Size**: 300 tokens per document chunk
- **Chunk Overlap**: 50 tokens for context continuity
- **Vector Search**: Top-5 most relevant documents
- **Model**: Mixtral-8x7b (free on Groq)
- **Embedding**: MiniLM-L6-v2 (fast, accurate)

## 🔐 Security

- API endpoints accept userId for personalization
- Files uploaded to secure `/uploads` directory
- Database stores only non-sensitive interaction data
- Environment variables for sensitive keys (GROQ_API_KEY)

## 🐛 Troubleshooting

### Backend fails to start
- Check Node.js version: `node --version`
- Ensure port 5000 is available
- Verify GROQ_API_KEY in .env

### Frontend connection error
- Check backend is running on port 5000
- Verify REACT_APP_API_URL in .env.local
- Check browser console for CORS errors

### Document upload fails
- File size limit: 50MB
- Supported formats: PDF, TXT, MD only
- Ensure upload directory exists

### Experiment script errors
- Backend must be running
- Groq API key must be valid
- Check network connectivity

## 📚 Resources

- [Langchain Docs](https://python.langchain.com/)
- [Groq Console](https://console.groq.com/)
- [FAISS](https://github.com/facebookresearch/faiss)
- [React Documentation](https://react.dev/)

## 🤝 Contributing

Contributions welcome! Areas for enhancement:
- Multimodal support (images, videos)
- Real-time web search integration
- Emotion-aware responses
- Advanced memory optimization
- Database scaling

## 📝 License

Open source project for educational purposes.

---

**Built with ❤️ for personalized, adaptive learning**
