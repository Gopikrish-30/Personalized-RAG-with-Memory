require("dotenv").config({ override: true });
const express = require("express");
const cors = require("cors");
const fileUpload = require("express-fileupload");
const path = require("path");

// Routes
const documentRoutes = require("./routes/documents");
const ragRoutes = require("./routes/rag");
const memoryRoutes = require("./routes/memory");
const metricsRoutes = require("./routes/metrics");

// Initialize DB
const { initializeDatabase } = require("./db/database");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));
app.use(fileUpload({ limits: { fileSize: 50 * 1024 * 1024 } }));

// Initialize database
initializeDatabase();

// Routes
app.use("/api/documents", documentRoutes);
app.use("/api/rag", ragRoutes);
app.use("/api/memory", memoryRoutes);
app.use("/api/metrics", metricsRoutes);

// Root route for quick browser checks
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Personal RAG backend is running",
    health: "/health",
    apiBase: "/api",
    endpoints: ["/api/memory", "/api/documents", "/api/rag", "/api/metrics"],
  });
});

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "OK", message: "Server is running" });
});

// Keep API errors as JSON instead of the default HTML "Cannot GET /..."
app.use((req, res, next) => {
  if (req.path.startsWith("/api/")) {
    return res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
  }
  next();
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: err.message || "Internal Server Error" });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📚 Memory-Augmented RAG System Started`);
});

module.exports = app;
