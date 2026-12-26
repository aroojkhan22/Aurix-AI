<div align="center">

# A U R I X

[![Live Demo](https://img.shields.io/badge/%E2%96%B6%20Live%20Demo-8B3057?style=for-the-badge)](https://aurix-ai-seven.vercel.app/)

### Your business. In sync.

An AI-powered operating system for modern businesses.

Bring customer conversations, intelligent agents, sales,
knowledge and automation into one connected workspace.

<br>

![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-18111D?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-18111D?style=for-the-badge&logo=typescript)
![Supabase](https://img.shields.io/badge/Supabase-18111D?style=for-the-badge&logo=supabase)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18111D?style=for-the-badge&logo=postgresql)

![AI Agents](https://img.shields.io/badge/AI_Agents-792F54?style=for-the-badge)
![Automation](https://img.shields.io/badge/Automation-983E64?style=for-the-badge)
![RAG](https://img.shields.io/badge/Knowledge_Retrieval-B54C70?style=for-the-badge)
![SaaS](https://img.shields.io/badge/SaaS-D65A68?style=for-the-badge)

<br>

[Overview](#the-vision) •
[Product Tour](#product-tour) •
[AI Workforce](#meet-the-workforce) •
[Architecture](#system-architecture) •
[Installation](#getting-started)

</div>

<br>

![Aurix Landing Experience](aurix-home.jpg)

---

<div align="center">

### 4 Specialized Agents · 12 Workspace Modules · One Connected Experience

</div>

---

## The Vision

A customer asks a question.

Someone checks the inventory, searches through business policies,
writes a response, records the order, updates stock and schedules
a follow-up.

Each step introduces another opportunity for delay, inconsistency
or missed communication.

**Aurix connects these operations through a shared business workspace.**

The platform brings together AI-assisted decision-making,
human approval, document intelligence and event-driven automation.

It is designed around the everyday operations of small businesses,
online stores and service-based teams.

---

## Product Tour

### 01 — Command Center

A centralized view of everything happening across the business.

![Aurix Command Center](aurix-overview.jpg)

Monitor business performance and move directly into the
workflows that need attention.

| Business metric | Purpose |
|---|---|
| Net Sales | Monitor revenue after returns |
| Orders | Track completed transactions |
| Contacts | Manage customer relationships |
| Inquiries | Monitor incoming requests |
| Follow-ups | Identify pending customer actions |
| Activity | Inspect recent workspace changes |

Includes a configurable business profile and light and dark themes.

---

## Meet the Workforce

### 02 — Specialized Business Agents

![Aurix AI Workforce](aurix-agents.jpg)

Aurix organizes business responsibilities into four specialized
agents, each focused on a different operational domain.

<table>
<tr>
<td width="50%" valign="top">

### 🛍️ Atlas

**Sales Intelligence**

- Product discovery
- Inventory lookup
- Budget-aware recommendations
- Product matching
- Sales assistance

</td>
<td width="50%" valign="top">

### 📚 Zara

**Customer Support**

- Policy retrieval
- Knowledge search
- Customer assistance
- Source-grounded information
- Missing information detection

</td>
</tr>

<tr>
<td width="50%" valign="top">

### 🎙️ Luna

**Voice & Scheduling**

- Customer booking assistance
- Appointment scheduling
- Availability management
- Voice-enabled interaction
- Calendar workflows

</td>
<td width="50%" valign="top">

### 📣 Nova

**Marketing Intelligence**

- Campaign preparation
- Product-focused content
- Promotional drafts
- Campaign scheduling
- Marketing assistance

</td>
</tr>
</table>

Each agent can be enabled or paused independently.
Users can configure instructions and inspect workflow behavior.

The default workspace uses deterministic business logic,
retrieval and templates. Configured language models can provide
additional review and rewriting capabilities.

---

### 03 — Intelligent Sales Inbox

Every customer conversation can become a structured business
workflow.

![Aurix Sales Inbox](aurix-inbox.jpg)

The inbox combines inventory information, business policies,
customer requests and editable responses.

#### Example customer inquiry

> Recommend a moisturizer under $30. How long is delivery,
> and can I get a refund?

Aurix searches the available business information and prepares
a response for review.

| Retrieved information | Result |
|---|---|
| Matching product | Cloud Barrier Cream |
| Product price | $26 |
| Availability | In stock |
| Delivery policy | Retrieved from knowledge base |
| Return policy | Retrieved from knowledge base |
| Decision | Awaiting human approval |

Users can inspect the evidence behind a response, personalize
the draft, listen to it and evaluate its usefulness.

---

## From conversation to conversion

A complete customer journey through the LumiGlow demonstration
workspace.

```mermaid
flowchart TD

    A[Customer Inquiry] --> B[Workflow Orchestrator]

    B --> C[Atlas - Inventory Search]
    B --> D[Zara - Policy Retrieval]

    C --> E[Evidence Collection]
    D --> E

    E --> F[Response Draft]
    F --> G{Human Review}

    G -->|Edit| F
    G -->|Approve Order| H[Create Order]
    G -->|Missing Evidence| I[Manual Review]

    H --> J[Update Inventory]
    H --> K[Update Customer Record]
    H --> L[Trigger Automation]

    J --> M[Business Analytics]
    K --> M
    L --> N[Customer Follow-up]

    style A fill:#843B5C,color:#fff
    style B fill:#57223E,color:#fff
    style G fill:#D96075,color:#fff
    style H fill:#287D68,color:#fff
    style M fill:#843B5C,color:#fff
    style N fill:#287D68,color:#fff
```

### A measurable workflow

The included sample workspace demonstrates how a single approved
transaction affects connected business records.

| Metric | Before | After |
|---|---:|---:|
| Net sales | $32 | $58 |
| Total orders | 1 | 2 |
| Product inventory | 17 | 16 |
| Transaction value | — | $26 |

These values represent a simulated business transaction.

---

## Beyond the Inbox

### 04 — Voice Desk

Manage customer bookings through typed requests or supported
browser speech capabilities.

- Voice recognition
- Text-to-speech assistance
- Appointment creation
- Availability checking
- Booking rescheduling
- Appointment cancellation
- Downloadable calendar events

### 05 — Customer Relationship Management

Maintain customer information and track the next action
associated with each relationship.

- Customer profiles
- Contact creation and management
- Lead qualification
- Customer pipeline
- Follow-up scheduling
- Reminder snoozing
- Completed task history

### 06 — Commerce & Inventory

Connect product recommendations with operational business data.

- Product creation
- Pricing management
- Searchable product attributes
- Stock monitoring
- Order confirmation
- Returns and refunds
- Inventory reconciliation

### 07 — Marketing Studio

Prepare promotional content directly from the product catalog.

- Product-based campaign drafts
- Editable marketing content
- Optional AI-assisted rewriting
- Campaign approval
- Internal campaign scheduling
- Campaign status tracking

Campaign scheduling creates internal reminders.
External social publishing is not performed automatically.

---

## Business Intelligence

### 08 — Analytics Workspace

![Aurix Business Analytics](aurix-analytics.jpg)

Explore the relationship between customer activity, product
performance and business outcomes.

| Analytics capability | Business value |
|---|---|
| Revenue visualization | Understand sales patterns |
| Date filtering | Investigate specific periods |
| Product filtering | Compare individual product performance |
| Order history | Inspect recorded transactions |
| Returns analysis | Understand revenue adjustments |
| CSV export | Continue analysis externally |
| Agent feedback | Review response usefulness |
| Manual review tracking | Identify unanswered customer needs |

The analytics workspace includes an optional larger sample dataset
for exploring trends across different reporting periods.

---

## Knowledge Intelligence

### 09 — Evidence-Based Document Retrieval

Aurix allows businesses to connect internal information with
customer-facing workflows.

Upload a business guide, return policy or service document and
retrieve relevant information from its contents.

```mermaid
flowchart LR

    A[PDF or Text] --> B[Extraction]
    B --> C[Document Chunks]
    C --> D[TF-IDF Vectors]
    D --> E[Similarity Search]
    E --> F[Ranked Evidence]
    F --> G[Response Review]

    style A fill:#57223E,color:#fff
    style D fill:#843B5C,color:#fff
    style G fill:#D96075,color:#fff
```

#### Retrieval capabilities

- PDF text extraction
- Document indexing
- Page-aware references
- TF-IDF vectorization
- Cosine similarity ranking
- Keyword coverage
- Evidence inspection
- Missing information detection

#### Example questions

> What is the return policy?

> How long does standard delivery take?

> What is the minimum order value for gift wrapping?

> Does the store offer a lifetime warranty?

When supporting information is insufficient, the workflow can
flag the request for human review.

Try the included [LumiGlow business guide](LumiGlow-Guide.pdf).

---

## Automation Engine

### 10 — Event-Driven Business Rules

Build configurable workflows around business events.

#### Example automation

| Configuration | Value |
|---|---|
| Trigger | Order confirmed |
| Condition | Order value ≥ $20 |
| Action | Create customer follow-up |
| Delay | One day |
| Status | Active |

```mermaid
flowchart LR
    A[Order Created] --> B{Value at least $20?}
    B -->|Yes| C[Schedule Follow-up]
    B -->|No| D[Skip]
    C --> E[Pending Job]
    E --> F[Execute Action]
    F --> G[Activity Log]

    style B fill:#843B5C,color:#fff
    style F fill:#287D68,color:#fff
```

### Automation capabilities

- Custom business conditions
- Workflow step ordering
- Rule activation and suspension
- Scheduled actions
- Background job processing
- Retry handling
- Execution history
- Duplicate event detection

An optional background worker processes eligible scheduled
actions independently of the browser.

---

## Connected Business Operations

### 11 — Integrations

Aurix supports event ingestion from external business systems
through signed webhook requests.

| Capability | Implementation |
|---|---|
| Event ingestion | HTTP webhooks |
| Authenticity verification | HMAC signatures |
| Duplicate protection | Event identifiers |
| Business routing | Workspace-specific configuration |
| Monitoring | Event history |
| Local development | Sample event sender |

Explore the [webhook sender](send-event.mjs) and
[background worker](jobs.mjs).

---

### 12 — Authentication & Team Management

Aurix supports both a demonstration workspace and a
Supabase-connected application mode.

#### Authentication

- Google OAuth with PKCE
- Email magic links
- Configurable email verification codes
- User onboarding
- Display name management
- Session management

#### Workspace permissions

| Capability | Owner | Editor | Viewer |
|---|:---:|:---:|:---:|
| View workspace | ✓ | ✓ | ✓ |
| Modify business records | ✓ | ✓ | — |
| Manage workspace access | ✓ | — | — |

#### Data protection

- PostgreSQL row-level security
- Workspace membership checks
- Server-side credential handling
- Version-based conflict detection
- Supabase Realtime integration

---

# Engineering

## System Architecture

```mermaid
flowchart TB

    A[React and Next.js Interface]

    A --> B[Application Layer]
    A --> C[Supabase Authentication]

    B --> D[Business Logic]
    B --> E[AI and Retrieval]
    B --> F[Automation Engine]

    D --> G[CRM and Commerce]
    D --> H[Bookings and Marketing]

    E --> I[Document Search]
    E --> J[Optional LLM Providers]

    F --> K[Background Worker]
    F --> L[Webhook Receiver]

    G --> M[(PostgreSQL)]
    H --> M
    K --> M
    L --> M
    C --> M

    M --> N[Realtime Updates]
    N --> A

    style A fill:#843B5C,color:#fff
    style E fill:#D96075,color:#fff
    style F fill:#843B5C,color:#fff
    style M fill:#287D68,color:#fff
```

## Technology Stack

| Domain | Technologies |
|---|---|
| Application Framework | Next.js 16 |
| User Interface | React 19 |
| Programming Language | TypeScript |
| Backend | Node.js, Next.js API Routes |
| Database | PostgreSQL |
| Backend Services | Supabase |
| Authentication | Google OAuth, Email Authentication |
| AI Providers | OpenAI, Ollama — optional |
| Document Processing | PDF.js |
| Information Retrieval | TF-IDF, Cosine Similarity |
| Automation | Event-driven rules, background jobs |
| Integration | REST APIs, Webhooks |
| Real-time synchronization | Supabase Realtime |
| Authorization | Role-based access, RLS |
| Continuous Integration | GitHub Actions |

---

## Engineering Decisions

<details>
<summary><b>Why use human-in-the-loop workflows?</b></summary>

<br>

Business decisions can affect customers, orders and inventory.

Aurix allows users to inspect supporting evidence and review
proposed responses before confirming important operations.

</details>

<details>
<summary><b>How does Aurix handle missing information?</b></summary>

<br>

The retrieval workflow evaluates available evidence and can
route incomplete requests for manual review.

Users can inspect the matching inventory records and policy
passages before accepting a response.

</details>

<details>
<summary><b>How are duplicate events handled?</b></summary>

<br>

Incoming webhook events carry identifiers that allow the
application to recognize repeated submissions.

This reduces the risk of processing the same business event
multiple times.

</details>

<details>
<summary><b>How are concurrent workspace changes managed?</b></summary>

<br>

Workspace updates use version checks to detect conflicting
changes. A stale update can be rejected so that users can
reload the latest workspace state.

</details>

<details>
<summary><b>Can Aurix operate without a paid AI provider?</b></summary>

<br>

Yes. The sandbox supports local retrieval, business rules,
templates and manual review without a paid language model.

Additional AI capabilities can be configured through supported
providers.

</details>

---

## Repository Guide

| Module | Responsibility |
|---|---|
| [app/page.tsx](app/page.tsx) | Main application interface |
| [app/core.ts](app/core.ts) | Business logic |
| [app/model.ts](app/model.ts) | Model integration |
| [app/knowledge.tsx](app/knowledge.tsx) | Knowledge workspace |
| [app/automations.tsx](app/automations.tsx) | Automation configuration |
| [app/rules.ts](app/rules.ts) | Business rules |
| [app/crm.ts](app/crm.ts) | Customer relationship logic |
| [app/analytics.ts](app/analytics.ts) | Analytics calculations |
| [app/team.tsx](app/team.tsx) | Team administration |
| [app/api](app/api/) | Server endpoints |
| [setup.sql](setup.sql) | Database initialization |
| [teams.sql](teams.sql) | Team access configuration |
| [jobs.mjs](jobs.mjs) | Background processing |
| [test.mjs](test.mjs) | Automated application tests |

---

# Getting Started

## Prerequisites

- Node.js 24
- npm
- Git
- Supabase account for connected mode

## 1. Clone the repository

```bash
git clone https://github.com/aroojkhan22/Aurix-AI.git
cd Aurix-AI
```

## 2. Install dependencies

```bash
npm ci
```

## 3. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Windows users can also launch the application using
`Start-Aurix.cmd`.

---

## Choose your experience

| Capability | Sandbox | Connected workspace |
|---|---|---|
| Sample business data | Included | Included |
| Sales workflows | ✓ | ✓ |
| Inventory management | ✓ | ✓ |
| Knowledge retrieval | ✓ | ✓ |
| Google authentication | — | Configurable |
| Cloud persistence | — | ✓ |
| Team collaboration | — | ✓ |
| External integrations | Simulated | Configurable |

Select **Try a live workflow** to explore the sandbox.

Sandbox changes reset when the page is refreshed.

---

## Environment Configuration

Create a `.env.local` file using `.env.example` as a reference.

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=

NEXT_PUBLIC_GOOGLE_ENABLED=false
NEXT_PUBLIC_EMAIL_MODE=link

OPENAI_API_KEY=
AI_ALLOWED_USERS=
OLLAMA_MODEL=

AURIX_WEBHOOK_OWNER=
AURIX_WEBHOOK_SECRET=

SUPABASE_SECRET_KEY=
AURIX_WORKER_OWNERS=
```

### Database setup

1. Create a Supabase project.
2. Run `setup.sql` in the SQL editor.
3. Run `teams.sql`.
4. Configure authentication providers.
5. Configure the required redirect URLs.
6. Restart the development server.

### Google authentication

Configure a Google OAuth web application and register the
Supabase authentication callback.

```text
https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback
```

Configure the OAuth client credentials inside Supabase.

Enable Google authentication only after completing the provider
configuration.

### Email verification

The application supports email sign-in links and configurable
verification codes.

Use the included [email template](email-code.html) when
configuring code-based authentication.

> Never commit private API keys, OAuth client secrets,
> database passwords or privileged Supabase credentials.

---

## Quality & Testing

<div align="center">

![Tests](https://img.shields.io/badge/Automated_Checks-58-287D68?style=for-the-badge)
![CI](https://img.shields.io/badge/CI-GitHub_Actions-843B5C?style=for-the-badge&logo=githubactions)

</div>

Run application tests.

```bash
npm test
```

Create a production build.

```bash
npm run build
```

Run the authorization checks after building.

```bash
node auth-check.mjs
```

Run the simulated webhook checks.

```bash
node --experimental-strip-types webhook-check.mjs
```

### Testing coverage areas

- Customer inquiry processing
- Product recommendation logic
- Knowledge retrieval
- Inventory calculations
- Order processing
- Business automation
- Workspace permissions
- Event handling
- Response validation

The application includes 58 automated application checks.

External OAuth completion, email delivery, live language model
inference and microphone permissions require separate integration
testing.

---

## Try Aurix in 90 Seconds

1. Open the LumiGlow sample workspace.
2. Navigate to **Agents** and inspect the four assistants.
3. Open **Inbox** and create a customer inquiry.
4. Ask for a moisturizer under $30.
5. Run the workflow.
6. Expand the retrieved evidence.
7. Review and personalize the generated response.
8. Confirm the sample order.
9. Inspect the updated inventory.
10. Review sales analytics and customer activity.
11. Explore automated follow-ups.
12. Upload the sample PDF and ask a policy question.

---

## Project Scope

Aurix is a full-stack portfolio application demonstrating
AI-assisted business operations, workflow orchestration and
multi-user workspace architecture.

The sample business uses fictional customer records and
simulated transactions.

External AI providers, authentication, email delivery and
background services require configuration.

Payment processing and automatic social media publishing are
outside the current implementation.

---

## Future Development

- [ ] Payment gateway integration
- [ ] WhatsApp Business integration
- [ ] Multi-channel customer messaging
- [ ] Semantic embedding-based retrieval
- [ ] Advanced agent evaluation dashboards
- [ ] Production observability
- [ ] Enterprise SSO
- [ ] Mobile application

---

<div align="center">

# Built by Arooj Khan

**Full Stack Developer · AI & Machine Learning Enthusiast**

Building intelligent applications that connect software,
automation and real business problems.

[![GitHub](https://img.shields.io/badge/GitHub-18111D?style=for-the-badge&logo=github)](https://github.com/aroojkhan22)
[![Portfolio](https://img.shields.io/badge/Portfolio-843B5C?style=for-the-badge&logo=vercel&logoColor=white)](https://arooj-portfolio-ivory.vercel.app/)

<br>

**AURIX — Your business. In sync.**

</div>
