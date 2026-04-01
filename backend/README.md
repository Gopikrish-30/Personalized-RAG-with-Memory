# Memory-Augmented RAG System - Backend

Backend server implementation using Express, Langchain, and FAISS.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create `.env` file:
```bash
cp .env.example .env
```

3. Update `.env` with your LLM provider settings:

```bash
LLM_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3-flash-preview
```

If you prefer Groq, set:

```bash
LLM_PROVIDER=groq
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=moonshotai/kimi-k2-instruct
```

4. Start development server:
```bash
npm run dev
```

## API Endpoints

### Documents
- `POST /api/documents/upload` - Upload a document
- `GET /api/documents/:userId` - Get user documents
- `DELETE /api/documents/:userId/:documentId` - Delete a document

### RAG Query
- `POST /api/rag/query` - Query with RAG
- `POST /api/rag/batch-query` - Batch queries

### Memory
- `POST /api/memory/init-user` - Initialize user
- `POST /api/memory/:userId/preferences` - Update preferences
- `GET /api/memory/:userId/preferences` - Get preferences
- `GET /api/memory/:userId/history` - Get interaction history
- `GET /api/memory/:userId/progress` - Get learning progress

### Metrics
- `GET /api/metrics/:userId/dashboard` - Get metrics dashboard
- `GET /api/metrics/:userId/retrieval-accuracy` - Get retrieval accuracy
- `GET /api/metrics/:userId/engagement` - Get engagement metrics

## Architecture

- **DocumentProcessor**: Chunks and processes documents (PDF, TXT, MD)
- **VectorStore**: FAISS embeddings and similarity search
- **MemoryManager**: User preferences and interaction history
- **RAGPipeline**: Gemini or Groq LLM integration with provider switching
- **MetricsTracker**: Performance analytics

## Database

SQLite database with tables for:
- Users
- Preferences
- Documents
- Interactions
- Learning Progress
- Metrics
