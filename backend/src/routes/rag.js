const express = require("express");
const router = express.Router();
const { v4: uuidv4 } = require("uuid");
const vectorStore = require("../modules/vectorStore");
const memoryManager = require("../modules/memoryManager");
const ragPipeline = require("../modules/ragPipeline");
const metricsTracker = require("../modules/metricsTracker");
const { db } = require("../db/database");

function normalizeTerms(text) {
  return (text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((term) => term.length > 2);
}

async function lexicalFallbackSearch(userId, query, topK = 5) {
  const queryTerms = Array.from(new Set(normalizeTerms(query)));
  if (queryTerms.length === 0) {
    return [];
  }

  const rows = await new Promise((resolve, reject) => {
    db.all(
      `SELECT documentId, chunkIndex, content, source, uploadedAt
       FROM document_chunks
       WHERE userId = ?
       ORDER BY uploadedAt DESC, chunkIndex ASC
       LIMIT 1000`,
      [userId],
      (err, result) => {
        if (err) reject(err);
        else resolve(result || []);
      }
    );
  });

  const scored = rows
    .map((row) => {
      const chunkText = (row.content || "").toLowerCase();
      let score = 0;

      for (const term of queryTerms) {
        if (chunkText.includes(term)) {
          score += 1;
        }
      }

      return {
        ...row,
        score,
      };
    })
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  return scored.map((row) => ({
    pageContent: row.content,
    metadata: {
      source: row.source || "uploaded-document",
      chunkIndex: row.chunkIndex,
      strategy: "lexical_fallback",
      documentId: row.documentId,
    },
  }));
}

// Query with RAG
router.post("/query", async (req, res) => {
  try {
    const { userId, query, feedback, disableRetrieval = false } = req.body;

    if (!userId || !query) {
      return res.status(400).json({ error: "userId and query are required" });
    }

    // Get user preferences
    const preferences = await memoryManager.getUserPreferences(userId);

    // Get memory context
    const memoryContext = await memoryManager.getContextFromMemory(userId, 3);

    // Retrieve relevant documents
    let retrievedDocs = [];
    if (!disableRetrieval) {
      retrievedDocs = await vectorStore.similaritySearch(userId, query, 5);
      if (!retrievedDocs || retrievedDocs.length === 0) {
        retrievedDocs = await lexicalFallbackSearch(userId, query, 5);
      }
    }

    // Generate response using RAG pipeline
    const response = await ragPipeline.generateResponse(query, retrievedDocs, preferences, memoryContext);

    // Store interaction
    const interaction = {
      query,
      response,
      retrievedDocuments: retrievedDocs.map((d) => d.pageContent),
      difficulty: preferences.difficultyLevel,
      explanationLevel: preferences.explanationLevel,
      feedback: feedback || null,
    };

    await memoryManager.storeInteraction(userId, interaction);

    // Record metrics
    if (feedback !== undefined) {
      await metricsTracker.recordMetric(userId, "feedback_score", feedback);
    }
    await metricsTracker.recordMetric(userId, "retrieval_count", retrievedDocs.length);

    res.json({
      success: true,
      query,
      response,
      retrievedDocs: retrievedDocs.map((d) => ({
        content: d.pageContent,
        metadata: d.metadata,
      })),
      preferences,
    });
  } catch (error) {
    console.error("Query error:", error);
    const upstreamMessage =
      error?.response?.data?.error?.message ||
      error?.error?.message ||
      error?.message ||
      "Failed to generate response";

    res.status(500).json({ error: upstreamMessage });
  }
});

// Batch query with multiple preferences
router.post("/batch-query", async (req, res) => {
  try {
    const { userId, queries, disableRetrieval = false } = req.body;

    if (!userId || !queries || !Array.isArray(queries)) {
      return res.status(400).json({ error: "userId and queries array are required" });
    }

    const preferences = await memoryManager.getUserPreferences(userId);
    const memoryContext = await memoryManager.getContextFromMemory(userId, 3);

    const results = await Promise.all(
      queries.map(async (queryObj) => {
        const { query, feedback } = queryObj;
        let retrievedDocs = [];
        if (!disableRetrieval) {
          retrievedDocs = await vectorStore.similaritySearch(userId, query, 5);
          if (!retrievedDocs || retrievedDocs.length === 0) {
            retrievedDocs = await lexicalFallbackSearch(userId, query, 5);
          }
        }
        const response = await ragPipeline.generateResponse(
          query,
          retrievedDocs,
          preferences,
          memoryContext
        );

        await memoryManager.storeInteraction(userId, {
          query,
          response,
          retrievedDocuments: retrievedDocs.map((d) => d.pageContent),
          feedback: feedback || null,
        });

        return {
          query,
          response,
          retrievedDocs: retrievedDocs.length,
        };
      })
    );

    res.json({
      success: true,
      queryCount: queries.length,
      results,
    });
  } catch (error) {
    console.error("Batch query error:", error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
