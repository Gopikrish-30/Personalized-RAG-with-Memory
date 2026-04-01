const { OllamaEmbeddings } = require("@langchain/community/embeddings/ollama");
const { FaissStore } = require("@langchain/community/vectorstores/faiss");
const path = require("path");
const fs = require("fs");

class VectorStore {
  constructor() {
    this.embeddings = new OllamaEmbeddings({
      baseUrl: "http://localhost:11434",
      model: "nomic-embed-text",
    });
    this.vectorStores = new Map();
    this.vectorDBPath = process.env.VECTOR_DB_PATH || "./data/vector_store";

    // Ensure vector store directory exists
    if (!fs.existsSync(this.vectorDBPath)) {
      fs.mkdirSync(this.vectorDBPath, { recursive: true });
    }
  }

  async addDocuments(userId, documents) {
    try {
      const storePath = path.join(this.vectorDBPath, `${userId}.faiss`);
      const metadataPath = path.join(this.vectorDBPath, `${userId}_meta.json`);

      let vectorStore;
      if (fs.existsSync(storePath)) {
        vectorStore = await FaissStore.loadFromPython(storePath, this.embeddings);
      } else {
        vectorStore = await FaissStore.fromDocuments(
          documents,
          this.embeddings,
          { basePath: path.join(this.vectorDBPath, userId) }
        );
      }

      this.vectorStores.set(userId, vectorStore);

      // Save metadata
      const metadata = {
        userId,
        documentCount: documents.length,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));

      return true;
    } catch (error) {
      console.error("Error adding documents to vector store:", error);
      throw error;
    }
  }

  async similaritySearch(userId, query, topK = 5) {
    try {
      let vectorStore = this.vectorStores.get(userId);

      if (!vectorStore) {
        const storePath = path.join(this.vectorDBPath, `${userId}.faiss`);
        if (fs.existsSync(storePath)) {
          vectorStore = await FaissStore.loadFromPython(storePath, this.embeddings);
          this.vectorStores.set(userId, vectorStore);
        } else {
          return [];
        }
      }

      const results = await vectorStore.similaritySearch(query, topK);
      return results;
    } catch (error) {
      console.error("Error in similarity search:", error);
      return [];
    }
  }

  async deleteUserStore(userId) {
    try {
      const storePath = path.join(this.vectorDBPath, `${userId}.faiss`);
      const metadataPath = path.join(this.vectorDBPath, `${userId}_meta.json`);

      if (fs.existsSync(storePath)) {
        fs.unlinkSync(storePath);
      }
      if (fs.existsSync(metadataPath)) {
        fs.unlinkSync(metadataPath);
      }

      this.vectorStores.delete(userId);
      return true;
    } catch (error) {
      console.error("Error deleting vector store:", error);
      throw error;
    }
  }
}

module.exports = new VectorStore();
