# AI-Powered Support Ticket Dashboard

> Full Stack Developer Round 2 Assignment — Codes 'n' Coffee Tech

---

## Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| Backend | Node.js + Express | Lightweight, fast, minimal boilerplate for REST APIs |
| Database | MongoDB + Mongoose | Flexible schema suits tickets well; embedded subdocuments avoid joins for messages and history |
| Authentication | JWT + bcryptjs | Stateless auth scales horizontally; bcrypt cost factor 12 for secure password storage |
| Frontend | React 18 + Vite | Fast HMR in dev, small production bundle, clean component model |
| Routing | React Router v6 | Standard client-side routing with protected route wrappers |
| AI | Anthropic Claude API (mock fallback) | Real AI in prod; keyword-based mock works offline without an API key |

---

## Quick Start

### Prerequisites
- Node.js 18+
- MongoDB running locally (`mongodb://localhost:27017`) or a MongoDB Atlas URI

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env — set MONGO_URI, JWT_SECRET, and optionally ANTHROPIC_API_KEY
npm run seed        # Seeds 4 agents, 5 customers, 6 tickets with hashed passwords
npm run dev         # Starts on http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev         # Starts on http://localhost:5173
```

Open [http://localhost:5173](http://localhost:5173)

### Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | priya@support.com | password123 |
| Agent | rahul@support.com | password123 |
| Customer | aditya@techcorp.com | password123 |

> Log in via the **Agent / Admin** tab for agents and admins. Use the **Customer** tab for customers.

---

## Schema Design

### Entities & Relationships

```
Agent    (1) ──────────── (*) Ticket   [assignedAgent ref]
Customer (1) ─────────── (*) Ticket   [customer ref]
Ticket   (1) ──────────── (*) Message  [embedded array]
Ticket   (1) ──────────── (*) StatusHistory [embedded array]
Ticket   (1) ──────────── (1) AIInsight    [embedded subdoc]
```

### Why Embed vs. Reference?

**Messages, StatusHistory, and AIInsight are embedded inside Ticket** because they are always fetched together with the ticket — never queried independently. Embedding eliminates `$lookup` joins on every detail page load and keeps the ticket document self-contained. A ticket with 50 messages stays well within MongoDB's 16 MB document limit.

**Agent and Customer are separate collections** because they represent different domain roles with different fields. Agents have `role` (admin/agent) and `isActive`. Customers have `plan` and `company`. Separating them also keeps auth logic isolated per entity type.

### Indexes

| Collection | Index | Reason |
|-----------|-------|--------|
| Ticket | `{ status: 1, createdAt: -1 }` | Primary list query — filter by status, sort newest first |
| Ticket | `{ priority: 1 }` | Filter by priority |
| Ticket | `{ customer: 1 }` | Scope tickets to a specific customer |
| Ticket | `{ assignedAgent: 1 }` | Scope tickets to a specific agent |
| Ticket | `{ title: "text", description: "text" }` | Full-text search across title and body |
| Ticket | `{ ticketNumber: 1 }` | Unique lookup by human-readable ID |
| Agent | `{ email: 1 }` unique | Login lookup |
| Agent | `{ isActive: 1 }` | Filter active agents in dropdowns |
| Customer | `{ email: 1 }` unique | Login lookup |
| Customer | `{ company: 1 }` | Filter/group by company |

**Ticket Number** (`TKT-00001`) is auto-generated on pre-save using a count-based hook — human-readable, safe to expose to customers, and never reused.

### Ticket Schema (key fields)

```js
{
  ticketNumber: String,       // TKT-00001 format, auto-generated
  title: String,              // max 200 chars, text-indexed
  description: String,        // full body, text-indexed
  status: Enum,               // open | in_progress | waiting | resolved | closed
  priority: Enum,             // low | medium | high | critical
  category: Enum,             // billing | technical | account | feature_request | other
  customer: ObjectId,         // ref → Customer
  assignedAgent: ObjectId,    // ref → Agent (nullable)
  tags: [String],

  messages: [{                // embedded — never queried standalone
    author: ObjectId,         // polymorphic ref (Agent or Customer)
    authorModel: String,
    body: String,
    isInternal: Boolean,      // internal notes hidden from customer
    createdAt: Date,
  }],

  statusHistory: [{           // immutable audit trail
    fromStatus: String,
    toStatus: String,
    changedBy: ObjectId,      // ref → Agent
    note: String,
    createdAt: Date,
  }],

  aiInsight: {                // embedded — regenerated in-place
    summary: String,
    suggestedPriority: Enum,
    sentiment: Enum,          // positive | neutral | frustrated | angry
    nextAction: String,
    isEdited: Boolean,        // true when an agent has overridden AI output
    editedBy: ObjectId,       // ref → Agent
    editedAt: Date,
    generatedAt: Date,
    modelUsed: String,        // 'mock' or 'claude-sonnet-4-...'
  },

  resolvedAt: Date,
  closedAt: Date,
}
```

---

## API Design

All endpoints return `{ success: true, data: ... }` or `{ success: false, message: "..." }`.  
All routes except `/api/auth/*` require a `Authorization: Bearer <token>` header.

### Auth

| Method | Endpoint | Auth | Description |
|--------|---------|------|-------------|
| POST | `/api/auth/login` | Public | Login agent or customer; body: `{ email, password, type: "agent"\|"customer" }` |
| POST | `/api/auth/register` | Public | Customer self-registration |

### Tickets

| Method | Endpoint | Auth | Description |
|--------|---------|------|-------------|
| GET | `/api/tickets` | Any | List tickets with filters + pagination (scoped by role) |
| GET | `/api/tickets/:id` | Any | Full ticket — messages, history, AI insight |
| POST | `/api/tickets` | Customer / Admin | Create ticket |
| PATCH | `/api/tickets/:id/status` | Agent / Admin | Update status (appends to history) |
| PATCH | `/api/tickets/:id/priority` | Admin only | Update priority |
| PATCH | `/api/tickets/:id/assign` | Admin only | Assign / unassign agent |
| POST | `/api/tickets/:id/messages` | Any | Add comment (internal flag stripped for customers) |
| POST | `/api/tickets/:id/ai-insight` | Agent / Admin | Generate or regenerate AI insight |
| PATCH | `/api/tickets/:id/ai-insight` | Agent / Admin | Override AI insight fields |

**Filters on `GET /api/tickets`:**  
`status`, `priority`, `assignedAgent`, `customer`, `search`, `page`, `limit`, `sortBy`, `sortOrder`, `mine`

### Agents

| Method | Endpoint | Auth | Description |
|--------|---------|------|-------------|
| GET | `/api/agents` | Any logged-in | List active agents |
| POST | `/api/agents` | Admin only | Register a new agent or admin |

### Other

| Method | Endpoint | Auth | Description |
|--------|---------|------|-------------|
| GET | `/api/customers` | Admin / Agent | List customers |
| GET | `/api/stats` | Any | Dashboard KPIs scoped by role (`?mine=true` for admin personal view) |
| GET | `/api/health` | Public | Health check |

### Role-Based Data Scoping

| Role | Tickets visible | Can create | Can assign | Can change priority |
|------|----------------|-----------|-----------|-------------------|
| Admin | All (or own via `?mine=true`) | Yes (on behalf of customer) | Yes | Yes |
| Agent | Assigned to them only | No | No | No |
| Customer | Their own only | Yes | No | No |

---

## Frontend Structure

```
src/
├── App.jsx                    # Routes + ProtectedRoute / AdminRoute / GuestRoute wrappers
├── context/
│   └── AuthContext.jsx        # Token + user stored in localStorage; login/logout helpers
├── services/
│   └── api.js                 # All fetch calls centralised; injects Bearer token on every request
├── components/
│   ├── Layout.jsx             # Sidebar nav (role-aware) + main content shell
│   ├── ui/
│   │   ├── index.jsx          # Shared primitives: Button, Input, Select, Card, Textarea,
│   │   │                      #   LoadingScreen, ErrorMessage, EmptyState
│   │   └── Badges.jsx         # StatusBadge, PriorityBadge, SentimentBadge
│   └── tickets/
│       └── AIInsightPanel.jsx # AI insight display, regenerate button, inline edit form
├── pages/
│   ├── LoginPage.jsx          # Agent/Admin + Customer tab toggle; demo credentials hint
│   ├── RegisterPage.jsx       # Customer self-registration
│   ├── DashboardPage.jsx      # KPI cards, CSS bar charts, trend chart (role-scoped)
│   ├── TicketListPage.jsx     # List + filters + pagination; All/My toggle for admin
│   ├── TicketDetailPage.jsx   # Ticket detail, conversation thread, sidebar controls
│   ├── CreateTicketPage.jsx   # Create form (customer/agent variations)
│   ├── AgentsPage.jsx         # Agent table with open/total counts (admin only)
│   └── AddAgentPage.jsx       # Add agent/admin form (admin only)
└── styles/
    └── globals.css            # CSS custom properties, reset, dark theme
```

**State management:** Local `useState` + `useEffect` per page — no external store needed at this scale. If the app grew to share ticket state across many pages (real-time updates, optimistic UI), React Query or Zustand would be introduced.

**Navigation is role-aware:**

| Role | Sidebar items |
|------|--------------|
| Admin | Dashboard, Tickets (All/My toggle), Agents |
| Agent | Dashboard, Tickets |
| Customer | Dashboard, Tickets, New Ticket |

---

## AI Feature Design

### Flow

```
Agent/Admin opens a ticket
  → clicks "Generate Insight"
  → POST /api/tickets/:id/ai-insight
      → generateAIInsight(ticket) is called
          → If ANTHROPIC_API_KEY present: sends structured JSON prompt to Claude
          → Else: runs keyword/regex heuristic mock
      → Output validated against enum allowlists before saving
      → Stored in ticket.aiInsight (overwrites previous; resets isEdited = false)
      → Frontend renders insight panel with Regenerate + Edit controls
```

### Key Design Decisions

**1. Storage** — AI insight is embedded in the ticket document. No separate collection means no extra query on every ticket load. The whole ticket — messages, history, and AI insight — is returned in a single read.

**2. Regeneration** — Agents can regenerate at any time. Each call overwrites the previous output and resets `isEdited = false`, so stale edits are never shown as AI-generated.

**3. Agent editing** — Agents can manually override any AI field (summary, priority, sentiment, next action). Edits are flagged with `isEdited: true`, `editedBy` (agent ref), and `editedAt`. The UI shows an "edited" badge when human-overridden so reviewers know the insight is not raw AI output.

**4. Preventing bad output from hurting UX:**
- API response is parsed and validated against `PRIORITIES` and `SENTIMENTS` enum lists before saving
- Invalid values fall back to sensible defaults (`medium` / `neutral`)
- If the Claude API call fails entirely, the mock heuristic runs instead — the user never sees an error
- Markdown code fences (```json ... ```) are stripped from the API response before parsing

**5. Audit trail** — `modelUsed` field stores `'mock'` or the Claude model ID (`claude-sonnet-4-...`). This lets future operators audit which insights came from real AI vs. heuristics.

**6. Uncertainty / confidence** — Not yet exposed at the surface. The schema has room to add a `confidence: Number` field. With real Claude API this could use log-probability sampling to surface low-confidence outputs with a visual warning.

---

## Known Limitations

- **No real-time updates** — Ticket changes by another user are not pushed to open sessions. A production system would use WebSockets (Socket.IO) or Server-Sent Events.
- **No file attachments** — Tickets support text only. Attachment support would use presigned S3 URLs stored as a `attachments: [{ url, filename, size }]` array on the ticket.
- **No email notifications** — Status changes and new messages do not trigger emails. A job queue (Bull + Redis) with a mailer (SendGrid) would handle this.
- **No pagination on messages** — All messages are loaded with the ticket. For high-volume tickets, message pagination or lazy loading would be needed.
- **Password reset** — No forgot-password or email verification flow.

---

## What I'd Improve With More Time

1. **Real-time** — Socket.IO rooms per ticket for live comment feeds and status change notifications
2. **AI confidence scores** — Surface uncertainty from the model so agents can judge when to trust suggestions
3. **Email notifications** — On ticket creation, status change, and new message (Bull queue + SendGrid)
4. **Attachment support** — File uploads via AWS S3 presigned URLs
5. **Analytics** — Average resolution time, SLA breach detection, agent workload heatmap
6. **Refresh tokens** — Current JWTs are 7-day access tokens. Refresh token rotation would improve security
7. **Pagination on messages** — Load last 20, paginate older history

---

## Architecture Notes

**Why MongoDB over a relational DB?**  
Ticket data maps naturally to a document: a ticket and all its related data (messages, history, AI insight) are always read together and never queried across tickets. MongoDB's embedded document model eliminates joins on the hottest read path. A relational DB would require 4–5 JOINs on every ticket detail load.

**Trade-off: embedded messages vs. separate collection**  
Embedding messages is fast for reads but means the ticket document grows with every comment. The practical limit is MongoDB's 16 MB document cap — at ~2 KB per message, a ticket can hold ~8,000 messages before hitting the limit, which is acceptable for a support ticket use case.

**Why two separate models (Agent, Customer) instead of one User model?**  
Their fields, roles, and auth flows are distinct enough that merging them would add conditional complexity everywhere. Separate models keep validation and permissions clean. A polymorphic `authorModel` field on messages handles the cross-reference cleanly.

**Why no Redux / external state manager?**  
The app is page-scoped: each page fetches its own data and local state is not shared across routes. Adding Redux at this scale would be premature optimisation. React Query would be the natural next step if caching and background re-fetching become important.
