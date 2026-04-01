require("dotenv").config({ path: "./backend/.env" });
const express = require("express");

console.log("Environment Variables:");
console.log("PORT:", process.env.PORT);
console.log("GROQ_API_KEY:", process.env.GROQ_API_KEY ? "SET" : "NOT SET");

// Try loading the server
try {
  const app = require("./backend/src/server.js");
  console.log("✅ Server loaded successfully");
} catch (err) {
  console.error("❌ Server load error:", err.message);
  console.error("Stack:", err.stack);
}
