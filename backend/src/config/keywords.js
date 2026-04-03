// config/keywords.js — Config-driven keyword rules

const CATEGORY_KEYWORDS = {
  Billing: {
    keywords: ["invoice", "charge", "payment", "billing", "refund", "subscription", "price", "cost", "fee", "overcharged", "transaction", "receipt", "plan", "upgrade", "downgrade", "cancel", "credit", "debit", "money", "paid", "pay"],
    weight: 1.0
  },
  Technical: {
    keywords: ["error", "bug", "crash", "broken", "not working", "issue", "problem", "fail", "exception", "timeout", "slow", "performance", "outage", "down", "unavailable", "500", "404", "login", "access", "connection", "server", "database", "api", "integration", "install", "update", "feature", "glitch", "freeze", "hang"],
    weight: 1.0
  },
  Account: {
    keywords: ["account", "password", "username", "email", "profile", "settings", "login", "sign in", "sign up", "register", "locked", "blocked", "suspended", "verify", "verification", "two-factor", "2fa", "authentication", "permission", "role", "access denied", "forgot", "reset"],
    weight: 1.0
  },
  "Feature Request": {
    keywords: ["feature", "request", "suggestion", "would be nice", "could you add", "please add", "wish", "enhancement", "improvement", "idea", "proposal", "support for", "integrate", "add option", "allow", "enable", "should have", "want", "need", "roadmap"],
    weight: 0.9
  },
  Security: {
    keywords: ["security", "hack", "breach", "vulnerability", "exploit", "unauthorized", "suspicious", "phishing", "malware", "virus", "data leak", "compromise", "stolen", "fraud", "identity", "threat"],
    weight: 1.2  // Custom rule: security gets boosted weight
  }
};

const PRIORITY_SIGNALS = {
  P0: {
    keywords: ["critical", "urgent", "emergency", "production down", "all users affected", "data loss", "security breach", "breach", "immediately", "asap", "outage", "down for everyone", "cannot access", "complete failure"],
    score: 100
  },
  P1: {
    keywords: ["high priority", "important", "blocking", "cannot work", "major", "significant", "urgent", "asap", "broken for many", "serious", "severe", "down"],
    score: 70
  },
  P2: {
    keywords: ["medium", "moderate", "when possible", "affects some", "intermittent", "sometimes", "occasionally", "workaround exists"],
    score: 40
  },
  P3: {
    keywords: ["low priority", "minor", "cosmetic", "nice to have", "suggestion", "small", "whenever", "no rush", "trivial"],
    score: 10
  }
};

const URGENCY_KEYWORDS = [
  "urgent", "asap", "immediately", "critical", "emergency", "now",
  "right away", "as soon as possible", "quickly", "please help",
  "down", "broken", "cannot", "can't", "not working", "stopped working"
];

// Custom rule: refund-specific handling (Customization Twist)
const CUSTOM_RULES = {
  refund: {
    keywords: ["refund", "money back", "reimbursement", "chargeback"],
    category: "Billing",
    priorityBoost: 15,  // Boost priority for refund-related tickets
    description: "Refund requests are escalated in priority due to financial sensitivity"
  }
};

module.exports = { CATEGORY_KEYWORDS, PRIORITY_SIGNALS, URGENCY_KEYWORDS, CUSTOM_RULES };
