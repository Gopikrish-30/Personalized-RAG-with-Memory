#!/usr/bin/env node

/**
 * Personal RAG - Comprehensive Testing & Experiment Script
 * This script tests all major components and runs metrics experiments
 */

const axios = require("axios");

const API_BASE = "http://localhost:5000/api";

// Colors for console output
const colors = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  cyan: "\x1b[36m",
};

const log = {
  success: (msg) => console.log(`${colors.green}✓${colors.reset} ${msg}`),
  error: (msg) => console.log(`${colors.red}✗${colors.reset} ${msg}`),
  info: (msg) => console.log(`${colors.blue}ℹ${colors.reset} ${msg}`),
  header: (msg) => console.log(`\n${colors.cyan}═══ ${msg} ═══${colors.reset}`),
  result: (msg) => console.log(`${colors.yellow}→${colors.reset} ${msg}`),
};

/**
 * Test Suite 1: User Initialization
 */
async function testUserInitialization() {
  log.header("Test 1: User Initialization");

  try {
    const response = await axios.post(`${API_BASE}/memory/init-user`, {
      email: `test_${Date.now()}@example.com`,
      name: "Test User",
    });

    const userId = response.data.userId;
    log.success("User initialized");
    log.result(`User ID: ${userId}`);

    return userId;
  } catch (error) {
    log.error(`Initialization failed: ${error.message}`);
    throw error;
  }
}

/**
 * Test Suite 2: User Preferences
 */
async function testPreferences(userId) {
  log.header("Test 2: User Preferences Management");

  try {
    // Set preferences
    const preferences = {
      explanationLevel: "detailed",
      difficultyLevel: "intermediate",
      learningStyle: "step-by-step",
      contentFormat: "notes",
    };

    const response = await axios.post(
      `${API_BASE}/memory/${userId}/preferences`,
      preferences
    );

    log.success("Preferences updated");
    log.result(`Settings: ${JSON.stringify(preferences, null, 2)}`);

    // Get preferences
    const getResponse = await axios.get(`${API_BASE}/memory/${userId}/preferences`);
    log.success("Preferences retrieved");

    return getResponse.data.preferences;
  } catch (error) {
    log.error(`Preference test failed: ${error.message}`);
    throw error;
  }
}

/**
 * Test Suite 3: Metrics Experiment
 */
async function testMetricsExperiment(userId) {
  log.header("Test 3: Metrics & Analytics Experiment");

  try {
    // Simulate multiple feedback scores
    const feedbackScores = [0.85, 0.9, 0.78, 0.92, 0.88, 0.95, 0.82];

    log.info("Recording simulated user feedback...");

    for (const score of feedbackScores) {
      await axios.post(`${API_BASE}/metrics/${userId}/record`, {
        metricType: "feedback_score",
        value: score,
      });
    }

    log.success("Feedback scores recorded");

    // Record retrieval counts
    for (let i = 0; i < feedbackScores.length; i++) {
      await axios.post(`${API_BASE}/metrics/${userId}/record`, {
        metricType: "retrieval_count",
        value: Math.floor(Math.random() * 5) + 3,
      });
    }

    log.success("Retrieval metrics recorded");

    // Get dashboard
    const dashboard = await axios.get(`${API_BASE}/metrics/${userId}/dashboard`);
    log.success("Metrics dashboard retrieved");

    const {
      retrievalAccuracy,
      progressRate,
      engagement,
    } = dashboard.data.dashboard;

    log.result(`Retrieval Accuracy: ${retrievalAccuracy}%`);
    log.result(`Progress Rate: ${progressRate}`);
    log.result(`Total Interactions: ${engagement.totalInteractions}`);
    log.result(`Topics Covered: ${engagement.topicsCovered}`);
    log.result(`Avg Per Topic: ${engagement.avgInteractionsPerTopic}`);

    return {
      retrievalAccuracy,
      progressRate,
      engagement,
    };
  } catch (error) {
    log.error(`Metrics experiment failed: ${error.message}`);
    throw error;
  }
}

/**
 * Test Suite 4: Learning Progress Tracking
 */
async function testLearningProgress(userId) {
  log.header("Test 4: Learning Progress Tracking");

  try {
    const topics = ["Mathematics", "Physics", "Chemistry", "Biology"];
    const progressUpdates = [];

    log.info("Simulating learning progress updates...");

    for (const topic of topics) {
      const progressLevel = Math.random() * 100;

      await axios.post(`${API_BASE}/memory/${userId}/progress`, {
        topic,
        progressLevel,
      });

      progressUpdates.push({
        topic,
        progress: progressLevel.toFixed(2),
      });
    }

    log.success("Progress updates recorded");

    // Get progress
    const progress = await axios.get(`${API_BASE}/memory/${userId}/progress`);
    log.success("Learning progress retrieved");

    progressUpdates.forEach((item) => {
      log.result(`${item.topic}: ${item.progress}%`);
    });

    return progress.data.progress;
  } catch (error) {
    log.error(`Learning progress test failed: ${error.message}`);
    throw error;
  }
}

/**
 * Test Suite 5: Interaction History
 */
async function testInteractionHistory(userId) {
  log.header("Test 5: Interaction History");

  try {
    log.info("Retrieving interaction history...");

    const history = await axios.get(`${API_BASE}/memory/${userId}/history?limit=10`);

    log.success(`Retrieved ${history.data.count} interactions`);

    if (history.data.interactions && history.data.interactions.length > 0) {
      log.result(`Latest interaction: ${history.data.interactions[0].query}`);
    } else {
      log.result("No interactions yet (expected for new user)");
    }

    return history.data.interactions;
  } catch (error) {
    log.error(`History retrieval failed: ${error.message}`);
    throw error;
  }
}

/**
 * Comprehensive Experiment
 */
async function runComprehensiveExperiment() {
  log.header("COMPREHENSIVE RAG SYSTEM EXPERIMENT");
  log.info("Testing Memory-Augmented RAG with metrics");

  const results = {
    startTime: new Date(),
    tests: {},
  };

  try {
    // Test 1: User Initialization
    const userId = await testUserInitialization();
    results.tests.initialization = { success: true, userId };

    // Test 2: Preferences
    const preferences = await testPreferences(userId);
    results.tests.preferences = { success: true, preferences };

    // Test 3: Metrics Experiment (Main experiment)
    const metrics = await testMetricsExperiment(userId);
    results.tests.metrics = { success: true, data: metrics };

    // Test 4: Learning Progress
    const progress = await testLearningProgress(userId);
    results.tests.progress = { success: true, count: progress.length };

    // Test 5: Interaction History
    const history = await testInteractionHistory(userId);
    results.tests.history = { success: true, count: history.length };

    // Summary
    log.header("EXPERIMENT SUMMARY");

    log.result(`Total Tests Passed: 5/5 ✓`);
    log.result(`Test User ID: ${userId}`);

    const metrics_data = results.tests.metrics.data;
    log.result(`\nKey Metrics:`);
    log.result(`  • Retrieval Accuracy: ${metrics_data.retrievalAccuracy}%`);
    log.result(`  • Progress Rate: ${metrics_data.progressRate}`);
    log.result(
      `  • Engagement Score: ${(metrics_data.engagement.totalInteractions * 10).toFixed(2)}`
    );

    log.header("✓ ALL TESTS COMPLETED SUCCESSFULLY!");

    results.endTime = new Date();
    results.duration = results.endTime - results.startTime;

    log.info(`Duration: ${results.duration}ms`);

    return results;
  } catch (error) {
    log.error(`Experiment failed: ${error.message}`);
    process.exit(1);
  }
}

// Run the experiment
if (require.main === module) {
  console.log(`
    ╔════════════════════════════════════════╗
    ║  Personal RAG System - Test Suite      ║
    ║  Memory-Augmented RAG Experiment       ║
    ╚════════════════════════════════════════╝
  `);

  runComprehensiveExperiment().catch((error) => {
    log.error(`Fatal error: ${error.message}`);
    process.exit(1);
  });
}

module.exports = {
  testUserInitialization,
  testPreferences,
  testMetricsExperiment,
  testLearningProgress,
  testInteractionHistory,
  runComprehensiveExperiment,
};
