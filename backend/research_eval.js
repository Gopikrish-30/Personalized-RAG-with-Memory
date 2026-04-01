#!/usr/bin/env node

require("dotenv").config({ override: true });

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const axios = require("axios");
const { db } = require("./src/db/database");

const PORT = process.env.PORT || 5000;
let API_BASE = process.env.EVAL_API_BASE || `http://localhost:${PORT}/api`;
const RESULTS_DIR = path.join(__dirname, "eval", "results");

async function resolveApiBase() {
	const candidates = [
		API_BASE,
		"http://localhost:5000/api",
		"http://localhost:5001/api",
	];

	for (const base of candidates) {
		try {
			const root = base.replace(/\/api$/, "");
			await axios.get(`${root}/health`, { timeout: 4000 });
			API_BASE = base;
			return API_BASE;
		} catch {
			// try next candidate
		}
	}

	throw new Error(
		`Unable to reach backend health endpoint on candidates: ${candidates.join(", ")}`
	);
}

function parseArgs(argv) {
	const options = {
		count: 20,
		userId: null,
		dataset: null,
		resume: false,
		checkpoint: null,
	};

	for (let i = 2; i < argv.length; i++) {
		const arg = argv[i];
		if (arg === "--count" && argv[i + 1]) {
			options.count = Math.max(5, parseInt(argv[i + 1], 10) || 20);
			i += 1;
		} else if (arg === "--user" && argv[i + 1]) {
			options.userId = argv[i + 1];
			i += 1;
		} else if (arg === "--dataset" && argv[i + 1]) {
			options.dataset = argv[i + 1];
			i += 1;
		} else if (arg === "--resume") {
			options.resume = true;
		} else if (arg === "--checkpoint" && argv[i + 1]) {
			options.checkpoint = argv[i + 1];
			i += 1;
		}
	}

	return options;
}

function tokenize(text) {
	return (text || "")
		.toLowerCase()
		.replace(/[^a-z0-9\s]/g, " ")
		.split(/\s+/)
		.filter(Boolean);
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

function rougeL(candidate, reference) {
	const c = tokenize(candidate);
	const r = tokenize(reference);
	if (!c.length || !r.length) {
		return 0;
	}

	const lcs = lcsLength(c, r);
	const precision = lcs / c.length;
	const recall = lcs / r.length;
	if (precision + recall === 0) {
		return 0;
	}
	return (2 * precision * recall) / (precision + recall);
}

function groundingCoverage(response, contextText) {
	const responseTokens = new Set(tokenize(response));
	const contextTokens = new Set(tokenize(contextText));
	if (!responseTokens.size || !contextTokens.size) {
		return 0;
	}

	let overlap = 0;
	responseTokens.forEach((token) => {
		if (contextTokens.has(token)) {
			overlap += 1;
		}
	});
	return overlap / responseTokens.size;
}

function avg(values) {
	if (!values.length) {
		return 0;
	}
	return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function queryAll(sql, params = []) {
	return new Promise((resolve, reject) => {
		db.all(sql, params, (err, rows) => {
			if (err) reject(err);
			else resolve(rows || []);
		});
	});
}

function pickBestSentence(text) {
	const sentences = (text || "")
		.split(/(?<=[.!?])\s+/)
		.map((s) => s.trim())
		.filter((s) => s.length >= 40);
	return sentences[0] || (text || "").slice(0, 200);
}

function buildQuestionFromSentence(sentence) {
	const phrase = sentence
		.replace(/\s+/g, " ")
		.trim()
		.split(" ")
		.slice(0, 10)
		.join(" ");
	return `According to the provided material, what is explained about: ${phrase}?`;
}

async function resolveEvaluationUserId(explicitUserId) {
	if (explicitUserId) {
		return explicitUserId;
	}

	const rows = await queryAll(
		`SELECT userId, COUNT(*) as chunkCount
		 FROM document_chunks
		 GROUP BY userId
		 ORDER BY chunkCount DESC
		 LIMIT 1`
	);

	if (!rows.length) {
		throw new Error(
			"No document chunks found. Upload documents first so evaluation questions can be auto-generated."
		);
	}

	return rows[0].userId;
}

async function loadAutoQuestions(userId, count) {
	const rows = await queryAll(
		`SELECT content, source
		 FROM document_chunks
		 WHERE userId = ?
		 ORDER BY uploadedAt DESC, chunkIndex ASC
		 LIMIT ?`,
		[userId, Math.max(count * 2, 60)]
	);

	const questions = [];
	for (const row of rows) {
		const sentence = pickBestSentence(row.content || "");
		if (!sentence || sentence.length < 30) {
			continue;
		}
		questions.push({
			question: buildQuestionFromSentence(sentence),
			reference_answer: sentence,
			topic: row.source || "document",
		});
		if (questions.length >= count) {
			break;
		}
	}

	if (questions.length < 5) {
		throw new Error(
			"Not enough chunk content to generate evaluation questions. Upload more documents with meaningful text."
		);
	}

	return questions;
}

function loadQuestionsFromDataset(datasetPath) {
	const resolved = path.isAbsolute(datasetPath)
		? datasetPath
		: path.join(__dirname, datasetPath);

	if (!fs.existsSync(resolved)) {
		throw new Error(`Dataset file not found: ${resolved}`);
	}

	const raw = fs.readFileSync(resolved, "utf8");
	const data = JSON.parse(raw);

	if (!Array.isArray(data) || data.length === 0) {
		throw new Error("Dataset file must contain a non-empty JSON array.");
	}

	const normalized = data
		.map((row, idx) => ({
			question: row.question,
			reference_answer: row.reference_answer || row.answer || "",
			topic: row.topic || `topic_${idx + 1}`,
		}))
		.filter((row) => row.question && row.reference_answer);

	if (!normalized.length) {
		throw new Error(
			"Dataset does not contain valid items with both 'question' and 'reference_answer' (or 'answer')."
		);
	}

	return normalized;
}

function questionsFingerprint(questions) {
	const payload = questions.map((q) => `${q.question}||${q.reference_answer}||${q.topic}`).join("\n");
	return crypto.createHash("sha1").update(payload).digest("hex");
}

function resolveCheckpointPath(argPath) {
	if (!argPath) {
		return path.join(RESULTS_DIR, "eval_checkpoint.json");
	}
	return path.isAbsolute(argPath) ? argPath : path.join(__dirname, argPath);
}

function loadCheckpoint(checkpointPath) {
	if (!fs.existsSync(checkpointPath)) {
		return null;
	}
	const raw = fs.readFileSync(checkpointPath, "utf8");
	return JSON.parse(raw);
}

function saveCheckpoint(checkpointPath, payload) {
	fs.mkdirSync(path.dirname(checkpointPath), { recursive: true });
	fs.writeFileSync(checkpointPath, JSON.stringify(payload, null, 2), "utf8");
}

async function runQuery(userId, question, disableRetrieval) {
	const start = Date.now();
	const response = await axios.post(`${API_BASE}/rag/query`, {
		userId,
		query: question,
		disableRetrieval,
	});
	const durationMs = Date.now() - start;

	const answer = response.data?.response || "";
	const retrievedDocs = response.data?.retrievedDocs || [];
	const contextText = retrievedDocs.map((d) => d?.content || "").join(" ");

	return {
		answer,
		contextText,
		durationMs,
	};
}

async function runSystemAnswer(userId, question) {
	return runQuery(userId, question, false);
}

async function runBaselineAnswer(userId, question) {
	return runQuery(userId, question, true);
}

function writeCsv(filePath, rows) {
	if (!rows.length) {
		fs.writeFileSync(filePath, "", "utf8");
		return;
	}
	const headers = Object.keys(rows[0]);
	const lines = [headers.join(",")];
	for (const row of rows) {
		lines.push(
			headers
				.map((h) => {
					const raw = row[h] === undefined || row[h] === null ? "" : String(row[h]);
					return `"${raw.replace(/"/g, '""')}"`;
				})
				.join(",")
		);
	}
	fs.writeFileSync(filePath, lines.join("\n"), "utf8");
}

function renderPlotsHtml(summary, perQuestion) {
	const labels = perQuestion.map((r) => `Q${r.index}`);
	const baselineCoverage = perQuestion.map((r) => Number(r.baseline_grounding_coverage));
	const systemCoverage = perQuestion.map((r) => Number(r.system_grounding_coverage));

	return `<!doctype html>
<html>
<head>
	<meta charset="utf-8" />
	<meta name="viewport" content="width=device-width, initial-scale=1" />
	<title>Research Evaluation Plots</title>
	<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
	<style>
		body { font-family: Segoe UI, Arial, sans-serif; background: #f8fafc; margin: 24px; }
		.grid { display: grid; grid-template-columns: 1fr; gap: 24px; }
		.card { background: white; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; }
		h1 { margin: 0 0 16px; }
		.meta { color: #475569; margin-bottom: 12px; }
	</style>
</head>
<body>
	<h1>RAG Evaluation Plots</h1>
	<div class="meta">Metrics: ROUGE-L and Grounding Coverage | Queries: ${summary.sample_size}</div>
	<div class="grid">
		<div class="card">
			<h3>Plot 1: Average Metric Comparison (Baseline vs RAG)</h3>
			<canvas id="barChart"></canvas>
		</div>
		<div class="card">
			<h3>Plot 2: Grounding Coverage per Query</h3>
			<canvas id="lineChart"></canvas>
		</div>
	</div>
	<script>
		const barCtx = document.getElementById('barChart');
		new Chart(barCtx, {
			type: 'bar',
			data: {
				labels: ['ROUGE-L', 'Grounding Coverage'],
				datasets: [
					{
						label: 'Baseline',
						data: [${summary.baseline_rouge_l}, ${summary.baseline_grounding_coverage}],
						backgroundColor: '#94a3b8'
					},
					{
						label: 'RAG System',
						data: [${summary.system_rouge_l}, ${summary.system_grounding_coverage}],
						backgroundColor: '#2563eb'
					}
				]
			},
			options: {
				scales: { y: { beginAtZero: true, max: 100 } }
			}
		});

		const lineCtx = document.getElementById('lineChart');
		new Chart(lineCtx, {
			type: 'line',
			data: {
				labels: ${JSON.stringify(labels)},
				datasets: [
					{
						label: 'Baseline Coverage',
						data: ${JSON.stringify(baselineCoverage)},
						borderColor: '#94a3b8',
						backgroundColor: 'rgba(148,163,184,0.2)',
						tension: 0.2
					},
					{
						label: 'RAG Coverage',
						data: ${JSON.stringify(systemCoverage)},
						borderColor: '#2563eb',
						backgroundColor: 'rgba(37,99,235,0.2)',
						tension: 0.2
					}
				]
			},
			options: {
				scales: { y: { beginAtZero: true, max: 100 } }
			}
		});
	</script>
</body>
</html>`;
}

async function run() {
	const args = parseArgs(process.argv);
	fs.mkdirSync(RESULTS_DIR, { recursive: true });

	console.log("Research evaluation started...");
	await resolveApiBase();
	console.log(`API base: ${API_BASE}`);

	const evalUserId = await resolveEvaluationUserId(args.userId);
	console.log(`Using userId: ${evalUserId}`);

	const questions = args.dataset
		? loadQuestionsFromDataset(args.dataset).slice(0, args.count)
		: await loadAutoQuestions(evalUserId, args.count);
	const fingerprint = questionsFingerprint(questions);
	const checkpointPath = resolveCheckpointPath(args.checkpoint);
	const questionsFile = path.join(RESULTS_DIR, "auto_questions.json");
	fs.writeFileSync(questionsFile, JSON.stringify(questions, null, 2), "utf8");
	console.log(`Questions generated: ${questions.length}`);
	console.log(`Checkpoint: ${checkpointPath}`);

	const resultMap = new Map();
	if (args.resume) {
		const checkpoint = loadCheckpoint(checkpointPath);
		if (checkpoint) {
			if (checkpoint.fingerprint && checkpoint.fingerprint !== fingerprint) {
				throw new Error(
					"Checkpoint does not match current question set. Remove checkpoint or run without --resume."
				);
			}
			for (const row of checkpoint.perQuestion || []) {
				resultMap.set(Number(row.index), row);
			}
			console.log(`Resuming from checkpoint with ${resultMap.size} completed queries.`);
		}
	}

	for (let i = 0; i < questions.length; i++) {
		if (resultMap.has(i + 1)) {
			console.log(`Skipping query ${i + 1}/${questions.length} (already completed)`);
			continue;
		}

		const item = questions[i];
		console.log(`Running query ${i + 1}/${questions.length}`);

		let baseline;
		let system;
		try {
			baseline = await runBaselineAnswer(evalUserId, item.question);
			system = await runSystemAnswer(evalUserId, item.question);
		} catch (error) {
			const details = error?.response?.data || error?.message || String(error);
			console.error(`Query ${i + 1} failed: ${JSON.stringify(details)}`);
			continue;
		}

		const baselineRouge = rougeL(baseline.answer, item.reference_answer) * 100;
		const systemRouge = rougeL(system.answer, item.reference_answer) * 100;

		const baselineGrounding = groundingCoverage(baseline.answer, baseline.contextText) * 100;
		const systemGrounding = groundingCoverage(system.answer, system.contextText) * 100;

		resultMap.set(i + 1, {
			index: i + 1,
			topic: item.topic,
			question: item.question,
			reference_answer: item.reference_answer,
			baseline_rouge_l: baselineRouge.toFixed(2),
			system_rouge_l: systemRouge.toFixed(2),
			baseline_grounding_coverage: baselineGrounding.toFixed(2),
			system_grounding_coverage: systemGrounding.toFixed(2),
			baseline_latency_ms: baseline.durationMs,
			system_latency_ms: system.durationMs,
		});

		saveCheckpoint(checkpointPath, {
			createdAt: new Date().toISOString(),
			apiBase: API_BASE,
			userId: evalUserId,
			count: questions.length,
			dataset: args.dataset || null,
			fingerprint,
			completed: resultMap.size,
			perQuestion: Array.from(resultMap.values()).sort((a, b) => a.index - b.index),
		});
	}

	const perQuestion = Array.from(resultMap.values()).sort((a, b) => a.index - b.index);

	const summary = {
		sample_size: perQuestion.length,
		baseline_rouge_l: avg(perQuestion.map((r) => Number(r.baseline_rouge_l))).toFixed(2),
		system_rouge_l: avg(perQuestion.map((r) => Number(r.system_rouge_l))).toFixed(2),
		baseline_grounding_coverage: avg(
			perQuestion.map((r) => Number(r.baseline_grounding_coverage))
		).toFixed(2),
		system_grounding_coverage: avg(
			perQuestion.map((r) => Number(r.system_grounding_coverage))
		).toFixed(2),
		baseline_latency_ms: avg(perQuestion.map((r) => Number(r.baseline_latency_ms))).toFixed(2),
		system_latency_ms: avg(perQuestion.map((r) => Number(r.system_latency_ms))).toFixed(2),
	};

	const timestamp = new Date().toISOString().replace(/[.:]/g, "-");
	const perQuestionCsv = path.join(RESULTS_DIR, `per_question_${timestamp}.csv`);
	const summaryCsv = path.join(RESULTS_DIR, `summary_${timestamp}.csv`);
	const summaryJson = path.join(RESULTS_DIR, `summary_${timestamp}.json`);
	const plotsHtml = path.join(RESULTS_DIR, `plots_${timestamp}.html`);

	writeCsv(perQuestionCsv, perQuestion);
	writeCsv(summaryCsv, [summary]);
	fs.writeFileSync(summaryJson, JSON.stringify({ summary, perQuestion }, null, 2), "utf8");
	fs.writeFileSync(plotsHtml, renderPlotsHtml(summary, perQuestion), "utf8");
	saveCheckpoint(checkpointPath, {
		createdAt: new Date().toISOString(),
		apiBase: API_BASE,
		userId: evalUserId,
		count: questions.length,
		dataset: args.dataset || null,
		fingerprint,
		completed: perQuestion.length,
		isComplete: perQuestion.length === questions.length,
		perQuestion,
		summary,
		outputs: {
			summaryJson,
			summaryCsv,
			perQuestionCsv,
			plotsHtml,
		},
	});

	console.log("\nEvaluation complete.");
	console.log(`Summary: ${summaryJson}`);
	console.log(`Summary CSV: ${summaryCsv}`);
	console.log(`Per-question CSV: ${perQuestionCsv}`);
	console.log(`Plots: ${plotsHtml}`);
	console.log("\nAverages");
	console.log(`Baseline ROUGE-L: ${summary.baseline_rouge_l}`);
	console.log(`RAG ROUGE-L: ${summary.system_rouge_l}`);
	console.log(`Baseline Grounding Coverage: ${summary.baseline_grounding_coverage}`);
	console.log(`RAG Grounding Coverage: ${summary.system_grounding_coverage}`);
}

run().catch((error) => {
	console.error(`Evaluation failed: ${error?.stack || error?.message || String(error)}`);
	process.exit(1);
});
