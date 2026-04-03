// tests/api.test.js
const request = require("supertest");
const path = require("path");
const fs = require("fs");

// Use test database
process.env.DB_PATH = path.join(__dirname, "../data/test.db");

const app = require("../src/app");

describe("POST /tickets/analyze", () => {
  test("returns 201 with analysis for valid message", async () => {
    const res = await request(app)
      .post("/tickets/analyze")
      .send({ message: "My invoice shows an incorrect charge. I need a refund." });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.category).toBeDefined();
    expect(res.body.data.priority).toBeDefined();
    expect(res.body.data.confidence).toBeDefined();
    expect(Array.isArray(res.body.data.keywords)).toBe(true);
  });

  test("returns 400 for empty message", async () => {
    const res = await request(app)
      .post("/tickets/analyze")
      .send({ message: "" });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Validation failed");
  });

  test("returns 400 for missing message", async () => {
    const res = await request(app)
      .post("/tickets/analyze")
      .send({});

    expect(res.status).toBe(400);
  });

  test("returns 400 for message too short", async () => {
    const res = await request(app)
      .post("/tickets/analyze")
      .send({ message: "hi" });

    expect(res.status).toBe(400);
  });
});

describe("GET /tickets", () => {
  test("returns list of tickets", async () => {
    const res = await request(app).get("/tickets");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  test("accepts limit and offset params", async () => {
    const res = await request(app).get("/tickets?limit=5&offset=0");
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeLessThanOrEqual(5);
  });

  test("returns 400 for invalid limit", async () => {
    const res = await request(app).get("/tickets?limit=abc");
    expect(res.status).toBe(400);
  });
});

describe("GET /tickets/stats", () => {
  test("returns stats", async () => {
    const res = await request(app).get("/tickets/stats");
    expect(res.status).toBe(200);
    expect(res.body.data.total).toBeDefined();
    expect(Array.isArray(res.body.data.byCategory)).toBe(true);
    expect(Array.isArray(res.body.data.byPriority)).toBe(true);
  });
});

describe("GET /health", () => {
  test("returns 200", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });
});

afterAll(() => {
  // Clean up test DB
  const testDb = path.join(__dirname, "../data/test.db");
  if (fs.existsSync(testDb)) fs.unlinkSync(testDb);
});
