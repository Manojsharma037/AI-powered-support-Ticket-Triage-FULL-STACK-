// src/index.js
const app = require("./app");

const PORT = process.env.PORT || 3001;

const server = app.listen(PORT, () => {
  console.log(`🎫 Ticket Triage API running on port ${PORT}`);
  console.log(`  Health: http://localhost:${PORT}/health`);
  console.log(`  Analyze: POST http://localhost:${PORT}/tickets/analyze`);
  console.log(`  List:    GET  http://localhost:${PORT}/tickets`);
});

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("SIGTERM received, shutting down...");
  server.close(() => {
    const { closeDb } = require("./config/database");
    closeDb();
    process.exit(0);
  });
});

module.exports = server;
