// tests/analyzer.test.js
const { analyzeTicket } = require("../src/services/analyzer");

describe("analyzeTicket", () => {
  // --- Input validation ---
  test("throws on empty string", () => {
    expect(() => analyzeTicket("")).toThrow("Invalid message");
  });

  test("throws on null", () => {
    expect(() => analyzeTicket(null)).toThrow("Invalid message");
  });

  // --- Category classification ---
  test("classifies billing ticket correctly", () => {
    const result = analyzeTicket("I was overcharged on my invoice last month. Please refund my payment.");
    expect(result.category).toBe("Billing");
  });

  test("classifies technical ticket correctly", () => {
    const result = analyzeTicket("The app keeps crashing with a 500 error whenever I try to log in.");
    expect(result.category).toBe("Technical");
  });

  test("classifies account ticket correctly", () => {
    const result = analyzeTicket("I forgot my password and my account is locked. Please reset my credentials.");
    expect(result.category).toBe("Account");
  });

  test("classifies feature request correctly", () => {
    const result = analyzeTicket("Would it be possible to add dark mode? It would be a nice enhancement.");
    expect(result.category).toBe("Feature Request");
  });

  test("classifies security ticket correctly", () => {
    const result = analyzeTicket("I think there was an unauthorized access to my account. Possible security breach.");
    expect(result.category).toBe("Security");
  });

  test("classifies unknown ticket as Other", () => {
    const result = analyzeTicket("Hello there how are you doing today");
    expect(result.category).toBe("Other");
  });

  // --- Priority assignment ---
  test("assigns P0 for critical outage", () => {
    const result = analyzeTicket("URGENT: Production is down for all users. Critical emergency!");
    expect(result.priority).toBe("P0");
  });

  test("assigns P1 for high priority issues", () => {
    const result = analyzeTicket("This is blocking our team. High priority issue with the API.");
    expect(result.priority).toBe("P1");
  });

  test("assigns P3 for low priority", () => {
    const result = analyzeTicket("Low priority suggestion: minor cosmetic issue with the button color.");
    expect(result.priority).toBe("P3");
  });

  // --- Urgency detection ---
  test("detects urgency keywords", () => {
    const result = analyzeTicket("ASAP please help, cannot access my dashboard.");
    expect(result.urgency).toBe(true);
  });

  test("no urgency for calm message", () => {
    const result = analyzeTicket("I would like to request a new feature for the next release.");
    expect(result.urgency).toBe(false);
  });

  // --- Confidence score ---
  test("returns confidence between 0 and 1", () => {
    const result = analyzeTicket("Invoice payment billing refund charge subscription");
    expect(result.confidence).toBeGreaterThanOrEqual(0);
    expect(result.confidence).toBeLessThanOrEqual(1);
  });

  // --- Keywords ---
  test("returns array of keywords", () => {
    const result = analyzeTicket("Billing error: overcharged on my subscription plan.");
    expect(Array.isArray(result.keywords)).toBe(true);
    expect(result.keywords.length).toBeGreaterThan(0);
  });

  // --- Custom rule: refund ---
  test("applies refund custom rule and boosts priority", () => {
    const result = analyzeTicket("I need a refund for my last payment. Please process money back.");
    expect(result.customRuleApplied).toBe("refund");
    expect(result.category).toBe("Billing");
    // Priority should be boosted — at least P2 or better
    expect(["P0", "P1", "P2"]).toContain(result.priority);
  });

  test("refund rule does not apply to non-refund tickets", () => {
    const result = analyzeTicket("My application crashed with an error code.");
    expect(result.customRuleApplied).toBeNull();
  });

  // --- Signals ---
  test("returns signals object", () => {
    const result = analyzeTicket("Billing error with my account payment.");
    expect(result.signals).toBeDefined();
    expect(result.signals.categoryScores).toBeDefined();
    expect(typeof result.signals.urgencyDetected).toBe("boolean");
  });
});
