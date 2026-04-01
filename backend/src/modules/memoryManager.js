const { db } = require("../db/database");
const { v4: uuidv4 } = require("uuid");

class MemoryManager {
  // Store user preferences
  async setUserPreferences(userId, preferences) {
    return new Promise((resolve, reject) => {
      const {
        explanationLevel = "medium",
        difficultyLevel = "beginner",
        learningStyle = "step-by-step",
        contentFormat = "notes",
      } = preferences;

      const id = uuidv4();

      db.serialize(() => {
        db.run(
          `INSERT INTO user_preferences
          (id, userId, explanationLevel, difficultyLevel, learningStyle, contentFormat, updatedAt)
          VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
          [id, userId, explanationLevel, difficultyLevel, learningStyle, contentFormat],
          function (insertErr) {
            if (insertErr) {
              reject(insertErr);
              return;
            }

            db.run(
              `DELETE FROM user_preferences
               WHERE userId = ? AND id != ?`,
              [userId, id],
              function (deleteErr) {
                if (deleteErr) reject(deleteErr);
                else {
                  resolve({
                    id,
                    userId,
                    explanationLevel,
                    difficultyLevel,
                    learningStyle,
                    contentFormat,
                  });
                }
              }
            );
          }
        );
      });
    });
  }

  // Get user preferences
  async getUserPreferences(userId) {
    return new Promise((resolve, reject) => {
      db.get(
        `SELECT * FROM user_preferences
         WHERE userId = ?
         ORDER BY datetime(updatedAt) DESC, rowid DESC
         LIMIT 1`,
        [userId],
        (err, row) => {
          if (err) reject(err);
          else
            resolve(
              row || {
                userId,
                explanationLevel: "medium",
                difficultyLevel: "beginner",
                learningStyle: "step-by-step",
                contentFormat: "notes",
              }
            );
        }
      );
    });
  }

  // Store interaction
  async storeInteraction(userId, interaction) {
    return new Promise((resolve, reject) => {
      const id = uuidv4();
      const {
        query,
        response,
        retrievedDocuments = [],
        difficulty,
        explanationLevel,
        feedback,
      } = interaction;

      db.run(
        `INSERT INTO interactions 
        (id, userId, query, response, retrievedDocuments, difficulty, explanationLevel, feedback)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          userId,
          query,
          response,
          JSON.stringify(retrievedDocuments),
          difficulty,
          explanationLevel,
          feedback,
        ],
        function (err) {
          if (err) reject(err);
          else resolve({ id, userId, ...interaction });
        }
      );
    });
  }

  // Get user interaction history
  async getInteractionHistory(userId, limit = 10) {
    return new Promise((resolve, reject) => {
      db.all(
        `SELECT * FROM interactions WHERE userId = ? ORDER BY timestamp DESC LIMIT ?`,
        [userId, limit],
        (err, rows) => {
          if (err) reject(err);
          else {
            const interactions = (rows || []).map((row) => ({
              ...row,
              retrievedDocuments: JSON.parse(row.retrievedDocuments || "[]"),
            }));
            resolve(interactions);
          }
        }
      );
    });
  }

  // Get learning progress
  async getLearningProgress(userId) {
    return new Promise((resolve, reject) => {
      db.all(
        `SELECT * FROM learning_progress WHERE userId = ? ORDER BY lastUpdated DESC`,
        [userId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows || []);
        }
      );
    });
  }

  // Update learning progress
  async updateLearningProgress(userId, topic, progressLevel) {
    return new Promise((resolve, reject) => {
      const id = uuidv4();

      db.run(
        `INSERT OR REPLACE INTO learning_progress 
        (id, userId, topic, progressLevel, lastUpdated)
        VALUES (
          COALESCE((SELECT id FROM learning_progress WHERE userId = ? AND topic = ?), ?),
          ?, ?, ?, CURRENT_TIMESTAMP
        )`,
        [userId, topic, id, userId, topic, progressLevel],
        function (err) {
          if (err) reject(err);
          else resolve({ id, userId, topic, progressLevel });
        }
      );
    });
  }

  // Get context from memory
  async getContextFromMemory(userId, topK = 5) {
    const preferences = await this.getUserPreferences(userId);
    const interactions = await this.getInteractionHistory(userId, topK);
    const progress = await this.getLearningProgress(userId);

    return {
      preferences,
      recentInteractions: interactions,
      learningProgress: progress,
    };
  }
}

module.exports = new MemoryManager();
