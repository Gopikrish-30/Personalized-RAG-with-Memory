const { RecursiveCharacterTextSplitter } = require("langchain/text_splitter");
const fs = require("fs");
const path = require("path");
const pdfParse = require("pdf-parse");

class DocumentProcessor {
  constructor() {
    this.splitter = new RecursiveCharacterTextSplitter({
      chunkSize: 300,
      chunkOverlap: 50,
      separators: ["\n\n", "\n", " ", ""],
    });
  }

  async processFile(filePath) {
    const ext = path.extname(filePath).toLowerCase();

    if (ext === ".pdf") {
      return await this.processPDF(filePath);
    } else if ([".txt", ".md"].includes(ext)) {
      return await this.processText(filePath);
    } else {
      throw new Error(`Unsupported file type: ${ext}`);
    }
  }

  async processPDF(filePath) {
    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdfParse(dataBuffer);
    return data.text;
  }

  async processText(filePath) {
    return fs.readFileSync(filePath, "utf-8");
  }

  async chunkDocument(content) {
    const chunks = await this.splitter.splitText(content);
    return chunks;
  }

  async processAndChunk(filePath) {
    const content = await this.processFile(filePath);
    const chunks = await this.chunkDocument(content);
    return {
      content,
      chunks,
      chunkCount: chunks.length,
    };
  }
}

module.exports = DocumentProcessor;
