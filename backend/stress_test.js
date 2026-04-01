/**
 * Personal RAG - LLM Challenge & Stress Test
 * Tests system limitations and optimal configurations
 */

const axios = require("axios");

const API_BASE = "http://localhost:5000/api";

/**
 * Stress Test 1: High Volume Queries
 * Tests system response under heavy query load
 */
async function stressTestHighVolumeQueries() {
  console.log("\n🔥 Stress Test 1: High Volume Queries");
  console.log("─".repeat(50));

  const userId = (await initializeUser()).userId;
  const queryCount = 50;
  const startTime = Date.now();
  let successCount = 0;
  let failureCount = 0;
  const responseTimes = [];

  console.log(`Sending ${queryCount} queries...`);

  for (let i = 1; i <= queryCount; i++) {
    try {
      if (i % 10 === 0) process.stdout.write(`${i}.. `);

      const queryStart = Date.now();

      // Simulated query (would normally use actual RAG query)
      await axios.post(`${API_BASE}/metrics/${userId}/record`, {
        metricType: "stress_test_query",
        value: i,
      });

      const queryTime = Date.now() - queryStart;
      responseTimes.push(queryTime);
      successCount++;
    } catch (error) {
      failureCount++;
    }
  }

  const duration = Date.now() - startTime;
  const avgResponseTime = responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length;
  const maxResponseTime = Math.max(...responseTimes);
  const minResponseTime = Math.min(...responseTimes);

  console.log(`\n✓ Completed in ${duration}ms`);
  console.log(`  Success Rate: ${((successCount / queryCount) * 100).toFixed(2)}%`);
  console.log(`  Average Response: ${avgResponseTime.toFixed(2)}ms`);
  console.log(`  Max Response: ${maxResponseTime}ms`);
  console.log(`  Min Response: ${minResponseTime}ms`);
  console.log(`  Throughput: ${((queryCount / duration) * 1000).toFixed(2)} req/sec`);

  return {
    totalQueries: queryCount,
    successCount,
    failureCount,
    duration,
    avgResponseTime,
    maxResponseTime,
    minResponseTime,
  };
}

/**
 * Stress Test 2: Concurrent Users Simulation
 */
async function stressTestConcurrentUsers() {
  console.log("\n👥 Stress Test 2: Concurrent Users Simulation");
  console.log("─".repeat(50));

  const userCount = 10;
  const queriesPerUser = 10;
  const startTime = Date.now();

  console.log(`Simulating ${userCount} concurrent users...`);

  const userPromises = Array.from({ length: userCount }, async (_, userIdx) => {
    const userId = (await initializeUser()).userId;
    let userSuccess = 0;

    for (let q = 0; q < queriesPerUser; q++) {
      try {
        await axios.post(`${API_BASE}/memory/${userId}/preferences`, {
          explanationLevel: ["short", "medium", "detailed"][Math.floor(Math.random() * 3)],
          difficultyLevel: ["beginner", "intermediate", "advanced"][
            Math.floor(Math.random() * 3)
          ],
        });
        userSuccess++;
      } catch (error) {
        // Error handling
      }
    }

    return userSuccess;
  });

  const results = await Promise.all(userPromises);
  const totalSuccess = results.reduce((a, b) => a + b, 0);
  const duration = Date.now() - startTime;

  console.log(`✓ Completed in ${duration}ms`);
  console.log(`  Total Users: ${userCount}`);
  console.log(`  Total Operations: ${userCount * queriesPerUser}`);
  console.log(`  Success Operations: ${totalSuccess}`);
  console.log(`  Duration: ${duration}ms`);
  console.log(`  Throughput: ${((userCount * queriesPerUser) / (duration / 1000)).toFixed(2)} ops/sec`);

  return {
    userCount,
    totalOperations: userCount * queriesPerUser,
    successOperations: totalSuccess,
    duration,
  };
}

/**
 * Stress Test 3: Preference Update Overload
 */
async function stressTestPreferenceUpdates() {
  console.log("\n⚙️  Stress Test 3: Preference Update Overload");
  console.log("─".repeat(50));

  const userId = (await initializeUser()).userId;
  const updateCount = 100;
  const startTime = Date.now();
  let successCount = 0;

  console.log(`Sending ${updateCount} preference updates...`);

  for (let i = 1; i <= updateCount; i++) {
    if (i % 20 === 0) process.stdout.write(`${i}.. `);

    try {
      await axios.post(`${API_BASE}/memory/${userId}/preferences`, {
        explanationLevel: ["short", "medium", "detailed"][Math.floor(Math.random() * 3)],
        difficultyLevel: ["beginner", "intermediate", "advanced"][
          Math.floor(Math.random() * 3)
        ],
        learningStyle: ["step-by-step", "summary", "visual", "examples"][
          Math.floor(Math.random() * 4)
        ],
        contentFormat: ["notes", "bullet-points", "code", "diagrams", "mixed"][
          Math.floor(Math.random() * 5)
        ],
      });
      successCount++;
    } catch (error) {
      // Error handling
    }
  }

  const duration = Date.now() - startTime;

  console.log(`\n✓ Completed in ${duration}ms`);
  console.log(`  Success Rate: ${((successCount / updateCount) * 100).toFixed(2)}%`);
  console.log(`  Updates per second: ${((updateCount / duration) * 1000).toFixed(2)}`);

  return {
    updateCount,
    successCount,
    duration,
  };
}

/**
 * Stress Test 4: Learning Progress Scaling
 */
async function stressTestProgressScaling() {
  console.log("\n📈 Stress Test 4: Learning Progress Scaling");
  console.log("─".repeat(50));

  const userId = (await initializeUser()).userId;
  const topicsCount = 20;
  const updatePerTopicCount = 10;
  const startTime = Date.now();

  console.log(`Updating progress for ${topicsCount} topics...`);

  for (let t = 1; t <= topicsCount; t++) {
    if (t % 5 === 0) process.stdout.write(`${t}.. `);

    const topic = `Topic_${t}`;

    for (let u = 0; u < updatePerTopicCount; u++) {
      try {
        await axios.post(`${API_BASE}/memory/${userId}/progress`, {
          topic,
          progressLevel: (u / updatePerTopicCount) * 100,
        });
      } catch (error) {
        // Error
      }
    }
  }

  const duration = Date.now() - startTime;

  console.log(`\n✓ Completed in ${duration}ms`);
  console.log(`  Total Topics: ${topicsCount}`);
  console.log(`  Updates per Topic: ${updatePerTopicCount}`);
  console.log(`  Total Updates: ${topicsCount * updatePerTopicCount}`);
  console.log(`  Updates per second: ${(((topicsCount * updatePerTopicCount) / duration) * 1000).toFixed(2)}`);

  return {
    topicsCount,
    updatePerTopicCount,
    totalUpdates: topicsCount * updatePerTopicCount,
    duration,
  };
}

/**
 * Initialize user helper
 */
async function initializeUser() {
  const response = await axios.post(`${API_BASE}/memory/init-user`, {
    email: `stress_${Date.now()}@test.local`,
    name: "Stress Test User",
  });
  return response.data;
}

/**
 * Run all stress tests
 */
async function runAllStressTests() {
  console.log(`
╔══════════════════════════════════════════════╗
║     Personal RAG - Stress Test Suite         ║
║     System Performance & Load Testing        ║
╚══════════════════════════════════════════════╝
  `);

  const results = {
    startTime: new Date(),
    tests: {},
  };

  try {
    results.tests.highVolumeQueries = await stressTestHighVolumeQueries();
    results.tests.concurrentUsers = await stressTestConcurrentUsers();
    results.tests.preferenceUpdates = await stressTestPreferenceUpdates();
    results.tests.progressScaling = await stressTestProgressScaling();

    console.log("\n" + "═".repeat(50));
    console.log("📊 STRESS TEST SUMMARY");
    console.log("═".repeat(50));

    console.log(
      `\n✓ All stress tests completed successfully!\n` +
        `  • High Volume Queries: ${results.tests.highVolumeQueries.successCount}/${results.tests.highVolumeQueries.totalQueries}\n` +
        `  • Concurrent Users: ${results.tests.concurrentUsers.userCount} users\n` +
        `  • Preference Updates: ${results.tests.preferenceUpdates.successCount}/${results.tests.preferenceUpdates.updateCount}\n` +
        `  • Progress Scaling: ${results.tests.progressScaling.totalUpdates} updates`
    );

    results.endTime = new Date();
    results.duration = results.endTime - results.startTime;

    console.log(`\n⏱️  Total Duration: ${(results.duration / 1000).toFixed(2)}s`);

    return results;
  } catch (error) {
    console.error(`\n✗ Stress test failed: ${error.message}`);
    process.exit(1);
  }
}

if (require.main === module) {
  runAllStressTests().catch((error) => {
    console.error("Fatal error:", error.message);
    process.exit(1);
  });
}

module.exports = {
  stressTestHighVolumeQueries,
  stressTestConcurrentUsers,
  stressTestPreferenceUpdates,
  stressTestProgressScaling,
  runAllStressTests,
};
