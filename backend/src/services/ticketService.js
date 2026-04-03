// services/ticketService.js
const { v4: uuidv4 } = require("uuid");
const { getDb } = require("../config/database");
const { analyzeTicket } = require("./analyzer");

function createTicket(message) {
  const analysis = analyzeTicket(message);
  const db = getDb();

  const id = uuidv4();
  const createdAt = new Date().toISOString();

  const stmt = db.prepare(`
    INSERT INTO tickets (id, message, category, priority, urgency, confidence, keywords, signals, custom_rule_applied, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    id,
    message,
    analysis.category,
    analysis.priority,
    analysis.urgency ? 1 : 0,
    analysis.confidence,
    JSON.stringify(analysis.keywords),
    JSON.stringify(analysis.signals),
    analysis.customRuleApplied || null,
    createdAt
  );

  return {
    id,
    message,
    ...analysis,
    createdAt
  };
}

function listTickets({ limit = 50, offset = 0, category, priority } = {}) {
  const db = getDb();

  let query = `SELECT * FROM tickets`;
  const params = [];
  const conditions = [];

  if (category) {
    conditions.push(`category = ?`);
    params.push(category);
  }
  if (priority) {
    conditions.push(`priority = ?`);
    params.push(priority);
  }

  if (conditions.length > 0) {
    query += ` WHERE ` + conditions.join(" AND ");
  }

  query += ` ORDER BY created_at DESC LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  const rows = db.prepare(query).all(...params);

  return rows.map(row => ({
    ...row,
    urgency: row.urgency === 1,
    keywords: JSON.parse(row.keywords),
    signals: JSON.parse(row.signals)
  }));
}

function getTicketById(id) {
  const db = getDb();
  const row = db.prepare(`SELECT * FROM tickets WHERE id = ?`).get(id);
  if (!row) return null;

  return {
    ...row,
    urgency: row.urgency === 1,
    keywords: JSON.parse(row.keywords),
    signals: JSON.parse(row.signals)
  };
}

function getStats() {
  const db = getDb();
  const total = db.prepare(`SELECT COUNT(*) as count FROM tickets`).get().count;
  const byCategory = db.prepare(`SELECT category, COUNT(*) as count FROM tickets GROUP BY category`).all();
  const byPriority = db.prepare(`SELECT priority, COUNT(*) as count FROM tickets GROUP BY priority ORDER BY priority`).all();

  return { total, byCategory, byPriority };
}

module.exports = { createTicket, listTickets, getTicketById, getStats };
