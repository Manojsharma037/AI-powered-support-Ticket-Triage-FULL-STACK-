// services/analyzer.js — Local NLP / heuristic-based AI logic
const { CATEGORY_KEYWORDS, PRIORITY_SIGNALS, URGENCY_KEYWORDS, CUSTOM_RULES } = require("../config/keywords");

/**
 * Normalize text: lowercase, collapse whitespace
 */
function normalizeText(text) {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

/**
 * Count keyword matches in normalized text
 * Returns { count, matched } for transparency
 */
function countMatches(text, keywords) {
  const matched = [];
  for (const kw of keywords) {
    if (text.includes(kw.toLowerCase())) {
      matched.push(kw);
    }
  }
  return { count: matched.length, matched };
}

/**
 * Classify the ticket into a category
 * Returns { category, scores, topKeywords }
 */
function classifyCategory(normalizedText) {
  const scores = {};
  const matchedKeywords = {};

  for (const [category, config] of Object.entries(CATEGORY_KEYWORDS)) {
    const { count, matched } = countMatches(normalizedText, config.keywords);
    scores[category] = count * config.weight;
    matchedKeywords[category] = matched;
  }

  // Check custom rules (Security boost)
  for (const [ruleName, rule] of Object.entries(CUSTOM_RULES)) {
    const { count } = countMatches(normalizedText, rule.keywords);
    if (count > 0) {
      // Force category override if custom rule matches
      scores[rule.category] = (scores[rule.category] || 0) + count * 2;
    }
  }

  const sortedCategories = Object.entries(scores)
    .filter(([, score]) => score > 0)
    .sort(([, a], [, b]) => b - a);

  const category = sortedCategories.length > 0 ? sortedCategories[0][0] : "Other";
  const topKeywords = matchedKeywords[category] || [];

  return { category, scores, topKeywords };
}

/**
 * Assign priority based on severity signals
 * Returns { priority, priorityScore }
 */
function assignPriority(normalizedText) {
  let highestScore = 0;
  let assignedPriority = "P3";

  for (const [priority, config] of Object.entries(PRIORITY_SIGNALS)) {
    const { count } = countMatches(normalizedText, config.keywords);
    if (count > 0) {
      const score = config.score * count;
      if (score > highestScore) {
        highestScore = score;
        assignedPriority = priority;
      }
    }
  }

  return { priority: assignedPriority, priorityScore: highestScore };
}

/**
 * Detect urgency
 */
function detectUrgency(normalizedText) {
  const { count, matched } = countMatches(normalizedText, URGENCY_KEYWORDS);
  return { isUrgent: count > 0, urgencyMatches: matched };
}

/**
 * Extract all relevant keywords for display
 */
function extractKeywords(normalizedText, categoryKeywords) {
  const allKeywords = new Set();

  // Category keywords
  for (const kw of categoryKeywords) allKeywords.add(kw);

  // Priority signal keywords
  for (const config of Object.values(PRIORITY_SIGNALS)) {
    const { matched } = countMatches(normalizedText, config.keywords);
    matched.forEach(k => allKeywords.add(k));
  }

  // Urgency keywords
  const { urgencyMatches } = detectUrgency(normalizedText);
  urgencyMatches.forEach(k => allKeywords.add(k));

  return [...allKeywords].slice(0, 10); // Cap at 10
}

/**
 * Calculate confidence score (0–1)
 * Based on number and spread of keyword matches
 */
function calculateConfidence(scores, totalKeywordMatches) {
  const values = Object.values(scores).filter(s => s > 0);
  if (values.length === 0) return 0.1;

  const topScore = Math.max(...values);
  const total = values.reduce((a, b) => a + b, 0);

  // Dominance ratio: how much the top category dominates
  const dominance = topScore / total;

  // Keyword coverage: more matches = more confident, capped at 1
  const coverage = Math.min(totalKeywordMatches / 5, 1);

  const rawConfidence = dominance * 0.6 + coverage * 0.4;
  return Math.round(rawConfidence * 100) / 100;
}

/**
 * Check if any custom rule applies
 */
function checkCustomRules(normalizedText) {
  for (const [ruleName, rule] of Object.entries(CUSTOM_RULES)) {
    const { count, matched } = countMatches(normalizedText, rule.keywords);
    if (count > 0) {
      return { ruleName, rule, matched };
    }
  }
  return null;
}

/**
 * Main analysis function
 */
function analyzeTicket(message) {
  if (!message || typeof message !== "string") {
    throw new Error("Invalid message: must be a non-empty string");
  }

  const normalizedText = normalizeText(message);

  // 1. Classify category
  const { category, scores, topKeywords } = classifyCategory(normalizedText);

  // 2. Assign priority
  let { priority, priorityScore } = assignPriority(normalizedText);

  // 3. Detect urgency
  const { isUrgent, urgencyMatches } = detectUrgency(normalizedText);

  // 4. Extract keywords
  const keywords = extractKeywords(normalizedText, topKeywords);

  // 5. Check custom rules
  const customRuleResult = checkCustomRules(normalizedText);
  let customRuleApplied = null;

  if (customRuleResult) {
    const { ruleName, rule } = customRuleResult;
    // Apply priority boost from custom rule
    const PRIORITY_ORDER = ["P0", "P1", "P2", "P3"];
    const currentIdx = PRIORITY_ORDER.indexOf(priority);
    const boostedScore = priorityScore + rule.priorityBoost;

    // Potentially upgrade priority one level if boost is significant
    if (rule.priorityBoost >= 15 && currentIdx > 0) {
      priority = PRIORITY_ORDER[currentIdx - 1];
    }

    customRuleApplied = ruleName;
  }

  // If urgency detected but priority is still P3, upgrade to P2
  if (isUrgent && priority === "P3") {
    priority = "P2";
  }

  // 6. Calculate confidence
  const totalMatches = Object.values(scores).filter(s => s > 0).reduce((a, b) => a + b, 0);
  const confidence = calculateConfidence(scores, totalMatches);

  // 7. Build signals summary
  const signals = {
    categoryScores: scores,
    urgencyDetected: isUrgent,
    urgencyKeywords: urgencyMatches,
    priorityScore,
    customRule: customRuleResult
      ? { name: customRuleResult.ruleName, matchedTerms: customRuleResult.matched }
      : null
  };

  return {
    category,
    priority,
    urgency: isUrgent,
    confidence,
    keywords,
    signals,
    customRuleApplied
  };
}

module.exports = { analyzeTicket };
