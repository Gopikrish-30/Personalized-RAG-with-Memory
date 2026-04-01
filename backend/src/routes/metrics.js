const express = require("express");
const router = express.Router();
const metricsTracker = require("../modules/metricsTracker");

// Get metrics dashboard
router.get("/:userId/dashboard", async (req, res) => {
  try {
    const { userId } = req.params;

    const dashboard = await metricsTracker.getMetricsDashboard(userId);

    res.json({
      success: true,
      dashboard,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get retrieval accuracy
router.get("/:userId/retrieval-accuracy", async (req, res) => {
  try {
    const { userId } = req.params;

    const accuracy = await metricsTracker.getRetrievalAccuracy(userId);

    res.json({
      success: true,
      retrievalAccuracy: accuracy,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get learning progress rate
router.get("/:userId/progress-rate", async (req, res) => {
  try {
    const { userId } = req.params;

    const progressRate = await metricsTracker.getLearningProgressRate(userId);

    res.json({
      success: true,
      progressRate,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get engagement metrics
router.get("/:userId/engagement", async (req, res) => {
  try {
    const { userId } = req.params;

    const engagement = await metricsTracker.getEngagementMetrics(userId);

    res.json({
      success: true,
      engagement,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get response quality metrics (BLEU/ROUGE-L/grounding)
router.get("/:userId/quality", async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 100 } = req.query;

    const quality = await metricsTracker.getResponseQualityMetrics(userId, parseInt(limit, 10));

    res.json({
      success: true,
      quality,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all metrics
router.get("/:userId/all", async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 100 } = req.query;

    const metrics = await metricsTracker.getUserMetrics(userId, parseInt(limit));

    res.json({
      success: true,
      metrics,
      count: metrics.length,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Record custom metric
router.post("/:userId/record", async (req, res) => {
  try {
    const { userId } = req.params;
    const { metricType, value } = req.body;

    if (!metricType || value === undefined) {
      return res.status(400).json({ error: "metricType and value are required" });
    }

    await metricsTracker.recordMetric(userId, metricType, value);

    res.json({
      success: true,
      message: "Metric recorded successfully",
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
