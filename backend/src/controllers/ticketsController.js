// controllers/ticketsController.js
const { body, query, validationResult } = require("express-validator");
const { createTicket, listTickets, getTicketById, getStats } = require("../services/ticketService");

// Validation middleware
const validateAnalyze = [
  body("message")
    .trim()
    .notEmpty().withMessage("Message is required")
    .isLength({ min: 5, max: 5000 }).withMessage("Message must be between 5 and 5000 characters")
];

const validateList = [
  query("limit").optional().isInt({ min: 1, max: 200 }).withMessage("Limit must be 1–200"),
  query("offset").optional().isInt({ min: 0 }).withMessage("Offset must be >= 0"),
  query("category").optional().isIn(["Billing", "Technical", "Account", "Feature Request", "Security", "Other"]),
  query("priority").optional().isIn(["P0", "P1", "P2", "P3"])
];

function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: "Validation failed",
      details: errors.array().map(e => ({ field: e.path, message: e.msg }))
    });
  }
  next();
}

// POST /tickets/analyze
async function analyzeTicketHandler(req, res) {
  try {
    const { message } = req.body;
    const ticket = createTicket(message);
    return res.status(201).json({ success: true, data: ticket });
  } catch (err) {
    console.error("Error analyzing ticket:", err);
    return res.status(500).json({ error: "Internal server error", message: err.message });
  }
}

// GET /tickets
async function listTicketsHandler(req, res) {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;
    const { category, priority } = req.query;

    const tickets = listTickets({ limit, offset, category, priority });
    return res.json({ success: true, data: tickets, count: tickets.length });
  } catch (err) {
    console.error("Error listing tickets:", err);
    return res.status(500).json({ error: "Internal server error", message: err.message });
  }
}

// GET /tickets/stats
async function statsHandler(req, res) {
  try {
    const stats = getStats();
    return res.json({ success: true, data: stats });
  } catch (err) {
    console.error("Error fetching stats:", err);
    return res.status(500).json({ error: "Internal server error", message: err.message });
  }
}

// GET /tickets/:id
async function getTicketHandler(req, res) {
  try {
    const ticket = getTicketById(req.params.id);
    if (!ticket) return res.status(404).json({ error: "Ticket not found" });
    return res.json({ success: true, data: ticket });
  } catch (err) {
    console.error("Error fetching ticket:", err);
    return res.status(500).json({ error: "Internal server error", message: err.message });
  }
}

module.exports = {
  validateAnalyze,
  validateList,
  handleValidationErrors,
  analyzeTicketHandler,
  listTicketsHandler,
  statsHandler,
  getTicketHandler
};
