// src/app.js
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const {
  validateAnalyze,
  validateList,
  handleValidationErrors,
  analyzeTicketHandler,
  listTicketsHandler,
  statsHandler,
  getTicketHandler
} = require("./controllers/ticketsController");

const app = express();

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || "*",
  methods: ["GET", "POST"],
  allowedHeaders: ["Content-Type"]
}));
app.use(express.json());
app.use(morgan("combined"));

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Routes
app.post("/tickets/analyze", validateAnalyze, handleValidationErrors, analyzeTicketHandler);
app.get("/tickets", validateList, handleValidationErrors, listTicketsHandler);
app.get("/tickets/stats", statsHandler);
app.get("/tickets/:id", getTicketHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: "Internal server error" });
});

module.exports = app;
