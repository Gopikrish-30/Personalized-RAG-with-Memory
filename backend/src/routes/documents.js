const express = require("express");
const router = express.Router();
const { v4: uuidv4 } = require("uuid");
const path = require("path");
const fs = require("fs");
const DocumentProcessor = require("../modules/documentProcessor");
const vectorStore = require("../modules/vectorStore");
const { db } = require("../db/database");
const { Document } = require("langchain/document");

// Upload document
router.post("/upload", async (req, res) => {
  try {
    console.log("[Upload] Starting upload process...");
    console.log("[Upload] Files:", req.files ? Object.keys(req.files) : "none");
    console.log("[Upload] Body:", req.body);

    if (!req.files || !req.files.file) {
      console.error("[Upload] No file uploaded");
      return res.status(400).json({ error: "No file uploaded. Please select a file." });
    }

    const { userId } = req.body;
    if (!userId) {
      console.error("[Upload] No userId provided");
      return res.status(400).json({ error: "userId is required in request body" });
    }

    const file = Array.isArray(req.files.file) ? req.files.file[0] : req.files.file;
    console.log(`[Upload] File received: ${file.name}, Size: ${file.size} bytes`);

    const uploadDir = process.env.UPLOAD_DIR || "./uploads";

    // Create uploads directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
      console.log(`[Upload] Created upload directory: ${uploadDir}`);
    }

    const filename = `${uuidv4()}_${file.name}`;
    const filePath = path.join(uploadDir, filename);

    // Save file
    console.log(`[Upload] Saving file to: ${filePath}`);
    await file.mv(filePath);
    console.log(`[Upload] File saved successfully`);

    // Verify file was saved
    if (!fs.existsSync(filePath)) {
      throw new Error("File was not saved to disk");
    }

    // Process document
    console.log(`[Upload] Processing document...`);
    const processor = new DocumentProcessor();
    let content, chunks;
    
    try {
      const result = await processor.processAndChunk(filePath);
      content = result.content;
      chunks = result.chunks;
      console.log(`[Upload] Document processed. Content length: ${content.length}, Chunks: ${chunks.length}`);
    } catch (procError) {
      console.error(`[Upload] Processing error:`, procError);
      throw new Error(`Failed to process document: ${procError.message}`);
    }

    // Store in vector database (with error tolerance)
    console.log(`[Upload] Adding to vector store...`);
    try {
      const documents = chunks.map(
        (chunk, idx) =>
          new Document({
            pageContent: chunk,
            metadata: {
              source: file.name,
              chunkIndex: idx,
              userId,
            },
          })
      );

      await vectorStore.addDocuments(userId, documents);
      console.log(`[Upload] Vector store update successful`);
    } catch (vectorError) {
      console.warn(`[Upload] Vector store error (non-critical):`, vectorError.message);
      // Continue even if vector store fails - we can still store in DB
    }

    // Store in database
    console.log(`[Upload] Storing metadata in database...`);
    const docId = uuidv4();
    await new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO documents (id, userId, filename, fileSize, contentLength, chunks, uploadedAt)
        VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
        [docId, userId, file.name, file.size, content.length, chunks.length],
        function (err) {
          if (err) {
            console.error(`[Upload] DB error:`, err);
            reject(err);
          } else {
            console.log(`[Upload] Database insert successful`);
            resolve();
          }
        }
      );
    });

    // Persist chunks for lexical fallback retrieval when vector search is unavailable
    if (chunks.length > 0) {
      await new Promise((resolve, reject) => {
        db.serialize(() => {
          const stmt = db.prepare(
            `INSERT INTO document_chunks (id, documentId, userId, chunkIndex, content, source, uploadedAt)
             VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`
          );

          for (let idx = 0; idx < chunks.length; idx++) {
            stmt.run([uuidv4(), docId, userId, idx, chunks[idx], file.name]);
          }

          stmt.finalize((err) => {
            if (err) reject(err);
            else resolve();
          });
        });
      });
    }

    console.log(`[Upload] Upload complete. DocID: ${docId}`);
    res.json({
      success: true,
      message: "Document uploaded successfully",
      documentId: docId,
      filename: file.name,
      chunks: chunks.length,
      contentLength: content.length,
    });
  } catch (error) {
    console.error("[Upload] Upload error:", error);
    res.status(500).json({ 
      error: error.message || "Upload failed",
      details: error.toString()
    });
  }
});

// Get user documents
router.get("/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    const documents = await new Promise((resolve, reject) => {
      db.all(
        `SELECT * FROM documents WHERE userId = ? ORDER BY uploadedAt DESC`,
        [userId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows || []);
        }
      );
    });

    res.json({
      success: true,
      documents,
      count: documents.length,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete document
router.delete("/:userId/:documentId", async (req, res) => {
  try {
    const { userId, documentId } = req.params;

    await new Promise((resolve, reject) => {
      db.run(
        `DELETE FROM document_chunks WHERE documentId = ? AND userId = ?`,
        [documentId, userId],
        function (err) {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    await new Promise((resolve, reject) => {
      db.run(`DELETE FROM documents WHERE id = ? AND userId = ?`, [documentId, userId], function (err) {
        if (err) reject(err);
        else resolve();
      });
    });

    res.json({
      success: true,
      message: "Document deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
