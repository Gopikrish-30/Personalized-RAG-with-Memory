const { db } = require("../db/database");
const { v4: uuidv4 } = require("uuid");

const EPSILON = 1e-9;

function tokenize(text) {
  return (text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function getNgrams(tokens, n) {
  const grams = [];
  for (let i = 0; i <= tokens.length - n; i++) {
    grams.push(tokens.slice(i, i + n).join(" "));
  }
  return grams;
}

function countMap(items) {
  const map = new Map();
  for (const item of items) {
    map.set(item, (map.get(item) || 0) + 1);
  }
  return map;
}

function modifiedPrecision(candidateTokens, referenceTokens, n) {
  const candCounts = countMap(getNgrams(candidateTokens, n));
  const refCounts = countMap(getNgrams(referenceTokens, n));

  let overlap = 0;
  let total = 0;

  for (const [gram, count] of candCounts.entries()) {
    total += count;
    overlap += Math.min(count, refCounts.get(gram) || 0);
  }

  return {
    overlap,
    total,
    precision: total > 0 ? overlap / total : 0,
  };
}

function computeBleu(candidateTokens, referenceTokens, maxN = 2) {
  if (!candidateTokens.length || !referenceTokens.length) {
    return 0;
  }

  let logPrecisionSum = 0;

  for (let n = 1; n <= maxN; n++) {
    const { precision } = modifiedPrecision(candidateTokens, referenceTokens, n);
    logPrecisionSum += Math.log(Math.max(precision, EPSILON));
  }

  const c = candidateTokens.length;
  const r = referenceTokens.length;
  const brevityPenalty = c > r ? 1 : Math.exp(1 - r / Math.max(c, 1));

  return brevityPenalty * Math.exp(logPrecisionSum / maxN);
}

function lcsLength(a, b) {
  if (!a.length || !b.length) {
    return 0;
  }

  const dp = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  return dp[a.length][b.length];
}

function computeRougeL(candidateTokens, referenceTokens) {
  if (!candidateTokens.length || !referenceTokens.length) {
    return 0;
  }

  const lcs = lcsLength(candidateTokens, referenceTokens);
  const precision = lcs / candidateTokens.length;
  const recall = lcs / referenceTokens.length;

  if (precision + recall === 0) {
    return 0;
  }

  return (2 * precision * recall) / (precision + recall);
}

function safeParseJson(value, fallback) {
  try {
    const parsed = JSON.parse(value);
    return parsed;
  } catch {
    return fallback;
  }
}

class MetricsTracker {
  // Store a metric
  async recordMetric(userId, metricType, value) {
    return new Promise((resolve, reject) => {
      const id = uuidv4();
      db.run(
        `INSERT INTO metrics (id, userId, metricType, value)
        VALUES (?, ?, ?, ?)`,
        [id, userId, metricType, value],
        function (err) {
          if (err) reject(err);
          else resolve({ id, userId, metricType, value });
        }
      );
    });
  }

  // Calculate retrieval accuracy
  async getRetrievalAccuracy(userId) {
    return new Promise((resolve, reject) => {
      db.all(
        `SELECT retrievedDocuments, feedback FROM interactions 
        WHERE userId = ? AND feedback IS NOT NULL`,
        [userId],
        (err, rows) => {
          if (err) {
            reject(err);
            return;
          }

          if (!rows || rows.length === 0) {
            resolve(0);
            return;
          }

          const avgFeedback = rows.reduce((sum, row) => sum + row.feedback, 0) / rows.length;
          resolve(Math.round(avgFeedback * 100) / 100);
        }
      );
    });
  }

  // Calculate learning progress rate
  async getLearningProgressRate(userId) {
    return new Promise((resolve, reject) => {
      db.all(
        `SELECT progressLevel, topic FROM learning_progress 
        WHERE userId = ? ORDER BY lastUpdated DESC LIMIT 10`,
        [userId],
        (err, rows) => {
          if (err) {
            reject(err);
            return;
          }

          if (!rows || rows.length < 2) {
            resolve(0);
            return;
          }

          const progressRate =
            (rows[0].progressLevel - rows[rows.length - 1].progressLevel) / rows.length;
          resolve(Math.max(0, progressRate));
        }
      );
    });
  }

  // Get engagement metrics
  async getEngagementMetrics(userId) {
    return new Promise((resolve, reject) => {
      db.get(
        `SELECT COUNT(*) as totalInteractions FROM interactions WHERE userId = ?`,
        [userId],
        (err, row) => {
          if (err) {
            reject(err);
            return;
          }

          db.get(
            `SELECT COUNT(DISTINCT topic) as topicsCovered FROM learning_progress WHERE userId = ?`,
            [userId],
            (err2, row2) => {
              if (err2) {
                reject(err2);
                return;
              }

              resolve({
                totalInteractions: row.totalInteractions,
                topicsCovered: row2.topicsCovered,
                avgInteractionsPerTopic:
                  row2.topicsCovered > 0
                    ? Math.round((row.totalInteractions / row2.topicsCovered) * 100) / 100
                    : 0,
              });
            }
          );
        }
      );
    });
  }

  // Get comprehensive metrics dashboard
  async getMetricsDashboard(userId) {
    try {
      const retrievalAccuracy = await this.getRetrievalAccuracy(userId);
      const progressRate = await this.getLearningProgressRate(userId);
      const engagement = await this.getEngagementMetrics(userId);
      const responseQuality = await this.getResponseQualityMetrics(userId);

      return {
        retrievalAccuracy,
        progressRate: Math.round(progressRate * 100) / 100,
        engagement,
        responseQuality,
        timestamp: new Date(),
      };
    } catch (error) {
      console.error("Error getting metrics dashboard:", error);
      throw error;
    }
  }

  // Get all metrics for a user
  async getUserMetrics(userId, limit = 100) {
    return new Promise((resolve, reject) => {
      db.all(
        `SELECT * FROM metrics WHERE userId = ? ORDER BY timestamp DESC LIMIT ?`,
        [userId, limit],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows || []);
        }
      );
    });
  }

  // Get BLEU/ROUGE-L style quality metrics from response vs retrieved context
  async getResponseQualityMetrics(userId, limit = 100) {
    return new Promise((resolve, reject) => {
      db.all(
        `SELECT response, retrievedDocuments FROM interactions
         WHERE userId = ?
         ORDER BY timestamp DESC
         LIMIT ?`,
        [userId, limit],
        (err, rows) => {
          if (err) {
            reject(err);
            return;
          }

          if (!rows || rows.length === 0) {
            resolve({
              sampleSize: 0,
              bleu1: 0,
              bleu2: 0,
              rougeL: 0,
              groundingCoverage: 0,
            });
            return;
          }

          let bleu1Sum = 0;
          let bleu2Sum = 0;
          let rougeLSum = 0;
          let groundingSum = 0;
          let usableCount = 0;

          for (const row of rows) {
            const responseText = row.response || "";
            const retrieved = safeParseJson(row.retrievedDocuments || "[]", []);
            const contextText = Array.isArray(retrieved) ? retrieved.join(" ") : "";

            const candidateTokens = tokenize(responseText);
            const referenceTokens = tokenize(contextText);

            if (!candidateTokens.length || !referenceTokens.length) {
              continue;
            }

            const bleu1 = computeBleu(candidateTokens, referenceTokens, 1);
            const bleu2 = computeBleu(candidateTokens, referenceTokens, 2);
            const rougeL = computeRougeL(candidateTokens, referenceTokens);

            const uniqueCandidate = new Set(candidateTokens);
            const uniqueReference = new Set(referenceTokens);
            let overlap = 0;
            uniqueCandidate.forEach((token) => {
              if (uniqueReference.has(token)) {
                overlap += 1;
              }
            });
            const groundingCoverage = overlap / Math.max(uniqueCandidate.size, 1);

            bleu1Sum += bleu1;
            bleu2Sum += bleu2;
            rougeLSum += rougeL;
            groundingSum += groundingCoverage;
            usableCount += 1;
          }

          if (usableCount === 0) {
            resolve({
              sampleSize: 0,
              bleu1: 0,
              bleu2: 0,
              rougeL: 0,
              groundingCoverage: 0,
            });
            return;
          }

          resolve({
            sampleSize: usableCount,
            bleu1: Math.round((bleu1Sum / usableCount) * 10000) / 100,
            bleu2: Math.round((bleu2Sum / usableCount) * 10000) / 100,
            rougeL: Math.round((rougeLSum / usableCount) * 10000) / 100,
            groundingCoverage: Math.round((groundingSum / usableCount) * 10000) / 100,
          });
        }
      );
    });
  }
}

module.exports = new MetricsTracker();
