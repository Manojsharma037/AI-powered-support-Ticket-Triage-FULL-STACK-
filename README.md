# 🎫 TriageAI — AI-Powered Support Ticket Triage

A full-stack application that analyzes support tickets using local NLP/heuristic logic, persists tickets in SQLite, and displays results in a polished React UI. **No external AI/LLM APIs used.**

---

## 📁 Folder Structure

```
ticket-triage/
├── docker-compose.yml
├── README.md
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── src/
│   │   ├── index.js                  # Server entry point
│   │   ├── app.js                    # Express app + routes
│   │   ├── config/
│   │   │   ├── database.js           # SQLite setup & schema
│   │   │   └── keywords.js           # Config-driven keyword rules
│   │   ├── controllers/
│   │   │   └── ticketsController.js  # Route handlers + validation
│   │   └── services/
│   │       ├── analyzer.js           # Core NLP/heuristic engine
│   │       └── ticketService.js      # DB operations (CRUD)
│   └── tests/
│       ├── analyzer.test.js          # Unit tests for classification logic
│       └── api.test.js               # Integration tests for API endpoints
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    ├── package.json
    └── src/
        ├── index.js
        └── App.js                    # Full React UI
```

---

## 🚀 Setup & Run

### Prerequisites
- Docker & Docker Compose installed

### Start the application
```bash
docker-compose up --build
```

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Health check**: http://localhost:3001/health

### Run without Docker (local dev)

**Backend:**
```bash
cd backend
npm install
npm start          # starts on port 3001
```

**Frontend:**
```bash
cd frontend
npm install
npm start          # starts on port 3000 (proxies API to :3001)
```

### Run Tests
```bash
cd backend
npm install
npm test
```

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/tickets/analyze` | Analyze a new support ticket |
| GET | `/tickets` | List tickets (supports `limit`, `offset`, `category`, `priority` filters) |
| GET | `/tickets/stats` | Aggregated stats by category and priority |
| GET | `/tickets/:id` | Get a single ticket by ID |
| GET | `/health` | Health check |

### POST /tickets/analyze

**Request:**
```json
{ "message": "I was overcharged on my invoice. Need urgent refund!" }
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid-here",
    "message": "I was overcharged on my invoice...",
    "category": "Billing",
    "priority": "P0",
    "urgency": true,
    "confidence": 0.92,
    "keywords": ["invoice", "charge", "refund", "overcharged", "urgent"],
    "signals": {
      "categoryScores": { "Billing": 6, "Technical": 0, ... },
      "urgencyDetected": true,
      "urgencyKeywords": ["urgent"],
      "customRule": { "name": "refund", "matchedTerms": ["refund"] }
    },
    "customRuleApplied": "refund",
    "createdAt": "2026-04-03T06:00:00.000Z"
  }
}
```

---

## 🧠 AI / NLP Logic (Local Only)

The analyzer lives in `backend/src/services/analyzer.js` and is entirely keyword/heuristic-based — no external APIs.

### Classification Pipeline

```
message → normalize → category scoring → priority scoring → urgency detection → keyword extraction → custom rules → confidence calculation
```

### 1. Category Classification
Keywords for each category are defined in `config/keywords.js` (config-driven). Each category has a `weight` multiplier. The analyzer counts keyword matches for each category and picks the highest scorer.

**Categories:** Billing · Technical · Account · Feature Request · Security · Other

### 2. Priority Assignment
Priority signals are matched with a `score` per match. Highest total score wins.

| Priority | Score | Example signals |
|----------|-------|-----------------|
| P0 | 100 | critical, production down, data loss, emergency |
| P1 | 70  | blocking, high priority, major, severe |
| P2 | 40  | intermittent, affects some, workaround exists |
| P3 | 10  | low priority, cosmetic, no rush |

### 3. Urgency Detection
Scans for words like: `urgent`, `asap`, `cannot`, `broken`, `down`, `immediately`.
If urgency is detected but priority is P3, it is automatically upgraded to P2.

### 4. Confidence Score
```
confidence = (dominance_ratio × 0.6) + (keyword_coverage × 0.4)
```
- **dominance_ratio**: top category score ÷ sum of all category scores
- **keyword_coverage**: min(total_matches / 5, 1)

---

## ⚡ Custom Rule: Refund Escalation

**Location:** `config/keywords.js` → `CUSTOM_RULES`

**Rule:** Any ticket containing words like `refund`, `money back`, `reimbursement`, or `chargeback` receives:
1. Automatic category assignment to **Billing**
2. A **+15 priority boost** — upgrades one priority level (e.g., P3→P2, P2→P1)
3. The field `customRuleApplied: "refund"` is stored and shown in the UI

**Rationale:** Refund requests carry financial sensitivity and often indicate a customer at high risk of churn. Early escalation reduces dispute escalation costs and improves CSAT. The boost is intentionally conservative (+1 level only) to avoid over-triaging routine refund inquiries.

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────┐
│                   Frontend                   │
│  React (Syne + Space Mono fonts)            │
│  • Submit panel  • Result panel             │
│  • Ticket history table (filter/sort)       │
│  • Stats bar (total, by priority)           │
└────────────────────┬────────────────────────┘
                     │ HTTP (proxied via nginx)
┌────────────────────▼────────────────────────┐
│                   Backend                    │
│  Express.js REST API                        │
│  ├── ticketsController (validation)         │
│  ├── analyzer (NLP engine)                  │
│  ├── ticketService (CRUD)                   │
│  └── SQLite via better-sqlite3              │
└─────────────────────────────────────────────┘
```

### Separation of Concerns
- **Controller** (`ticketsController.js`): HTTP layer — request parsing, validation, response formatting
- **Service** (`ticketService.js`): Business/DB layer — persisting and querying tickets
- **Analyzer** (`analyzer.js`): Pure function logic — no side effects, fully testable
- **Config** (`keywords.js`): All classification rules are externalized here — change rules without touching logic

### Data Model
```sql
CREATE TABLE tickets (
  id TEXT PRIMARY KEY,              -- UUID
  message TEXT NOT NULL,            -- original ticket text
  category TEXT NOT NULL,           -- Billing | Technical | Account | Feature Request | Security | Other
  priority TEXT NOT NULL,           -- P0 | P1 | P2 | P3
  urgency INTEGER NOT NULL,         -- 0 | 1
  confidence REAL NOT NULL,         -- 0.0 – 1.0
  keywords TEXT NOT NULL,           -- JSON array
  signals TEXT NOT NULL,            -- JSON object (full scoring breakdown)
  custom_rule_applied TEXT,         -- rule name or NULL
  created_at TEXT NOT NULL          -- ISO 8601
);
```

---

## 🔬 Reflection

### Design Decisions

**Why SQLite?** The assignment scoped to "local via Docker" — SQLite requires zero infrastructure, has no separate container, survives volume mounts between restarts, and is perfectly performant for this scale. Using Postgres would add complexity with no benefit here.

**Why better-sqlite3 (sync)?** For a ticket triage API, synchronous DB calls are actually fine — Node.js's event loop isn't blocked in a meaningful way for the request volumes expected, and the code becomes dramatically simpler and more readable without callback/promise chains around every query.

**Why config-driven keywords?** Separating rules from logic (`config/keywords.js`) means a non-engineer can tune classification quality without touching analyzer code. This is the most impactful real-world improvement for a triage system.

**Why a pure function for the analyzer?** `analyzeTicket()` takes a string, returns a plain object, no side effects. This makes it trivially testable — all 18 unit tests run without any mocking, DB setup, or HTTP.

### Trade-offs

| Decision | Benefit | Cost |
|----------|---------|------|
| Keyword heuristics | No API cost, fully local | Lower accuracy than ML on edge cases |
| SQLite | Zero infra, simple | Not horizontally scalable |
| Sync DB calls | Readable code | Not suitable for high concurrency |
| Single React file | Simple structure | Would need splitting at scale |

### Limitations
1. **No ML model** — keyword matching can misclassify nuanced tickets (e.g. "I don't want to cancel" might still trigger cancellation keywords)
2. **No pagination UI** — backend supports limit/offset but frontend shows latest 50
3. **No ticket editing or deletion** — read-only after creation by design
4. **English only** — keyword list is English; multilingual support would need translation layer

### What I'd Improve With More Time
1. Add a simple **TF-IDF scorer** to weight rare keywords higher than common ones
2. Add **semantic similarity** using a locally bundled small model (e.g. `@xenova/transformers` with `all-MiniLM-L6-v2`) — still no external API
3. Add **ticket search** and full pagination in the UI
4. Add **WebSocket** for live updates when new tickets arrive
5. Add **Prometheus metrics** endpoint for observability
6. Write **E2E tests** with Playwright covering the full UI flow

---

## 🧪 Test Results

Run with: `cd backend && npm test`

**Analyzer unit tests** (`tests/analyzer.test.js`) — 18 tests:
- Input validation (empty/null)
- Category classification for all 6 categories
- Priority assignment (P0/P1/P3)
- Urgency detection
- Confidence score range
- Keyword array structure
- Custom refund rule application
- Signals object structure

**API integration tests** (`tests/api.test.js`) — 9 tests:
- POST /tickets/analyze (valid, empty, missing, too short)
- GET /tickets (list, limit/offset, invalid params)
- GET /tickets/stats
- GET /health

---

## 🐳 Docker Notes

```bash
# Build and start
docker-compose up --build

# Run in background
docker-compose up -d --build

# View logs
docker-compose logs -f

# Stop
docker-compose down

# Stop and remove data volume
docker-compose down -v
```

Data is persisted in a Docker named volume `ticket_data` so tickets survive container restarts.
