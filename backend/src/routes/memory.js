const express = require("express");
const router = express.Router();
const { v4: uuidv4 } = require("uuid");
const memoryManager = require("../modules/memoryManager");
const { db } = require("../db/database");

// Initialize user
router.post("/init-user", async (req, res) => {
  try {
    let { email, name } = req.body;
    
    // Generate unique email if not provided
    if (!email || email.trim() === "") {
      email = `user_${uuidv4().slice(0, 8)}@local.dev`;
    } else {
      // Sanitize email to allow duplicates by appending timestamp
      // (optional, or allow multiple users with same email)
    }

    const userId = uuidv4();
    const userName = name || email.split("@")[0] || "User";

    console.log(`[Init-user] Creating user: ${userId}, email: ${email}, name: ${userName}`);

    await new Promise((resolve, reject) => {
      db.run(
        `INSERT OR REPLACE INTO users (id, name, email, createdAt, updatedAt) 
         VALUES (?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
        [userId, userName, email],
        function (err) {
          if (err) {
            console.error("[Init-user] DB Error:", err);
            reject(new Error(`Database error: ${err.message}`));
          } else {
            console.log(`[Init-user] User created successfully`);
            resolve();
          }
        }
      );
    });

    // Initialize default preferences
    try {
      await memoryManager.setUserPreferences(userId, {
        explanationLevel: "medium",
        difficultyLevel: "beginner",
        learningStyle: "step-by-step",
        contentFormat: "notes",
      });
      console.log(`[Init-user] Preferences set successfully`);
    } catch (prefError) {
      console.error("[Init-user] Preferences error:", prefError);
      // Don't fail, just continue
    }

    res.json({
      success: true,
      userId,
      email,
      name: userName,
      message: "User initialized successfully",
    });
  } catch (error) {
    console.error("[Init-user] Error:", error);
    res.status(500).json({ 
      error: error.message || "Failed to initialize user",
      details: error.toString()
    });
  }
});

// Set user preferences
router.post("/:userId/preferences", async (req, res) => {
  try {
    const { userId } = req.params;
    const preferences = req.body;

    await memoryManager.setUserPreferences(userId, preferences);

    res.json({
      success: true,
      message: "Preferences updated successfully",
      preferences,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get user preferences
router.get("/:userId/preferences", async (req, res) => {
  try {
    const { userId } = req.params;

    const preferences = await memoryManager.getUserPreferences(userId);

    res.json({
      success: true,
      preferences,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get interaction history
router.get("/:userId/history", async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 10 } = req.query;

    const interactions = await memoryManager.getInteractionHistory(userId, parseInt(limit));

    res.json({
      success: true,
      interactions,
      count: interactions.length,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get learning progress
router.get("/:userId/progress", async (req, res) => {
  try {
    const { userId } = req.params;

    const progress = await memoryManager.getLearningProgress(userId);

    res.json({
      success: true,
      progress,
      count: progress.length,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update learning progress
router.post("/:userId/progress", async (req, res) => {
  try {
    const { userId } = req.params;
    const { topic, progressLevel } = req.body;

    if (!topic || progressLevel === undefined) {
      return res.status(400).json({ error: "topic and progressLevel are required" });
    }

    await memoryManager.updateLearningProgress(userId, topic, progressLevel);

    res.json({
      success: true,
      message: "Learning progress updated",
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get memory context
router.get("/:userId/context", async (req, res) => {
  try {
    const { userId } = req.params;

    const context = await memoryManager.getContextFromMemory(userId, 5);

    res.json({
      success: true,
      context,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
