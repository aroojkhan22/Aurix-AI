<div align="center">

# ✦ AURIX
### AI-Powered Business Operating System

From customer conversations to business operations, in one intelligent workspace.

![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)

</div>

---

## Overview

Aurix is an AI-powered business management platform designed to help small businesses manage customer inquiries, sales, inventory, marketing and automated workflows from a centralized workspace.

The platform combines intelligent information retrieval, human-reviewed decisions and business automation to simplify everyday operations.

## Key Features

### Intelligent Sales Inbox
- Customer inquiry processing
- Inventory-aware product recommendations
- Evidence-based reply generation
- Editable responses and human approval
- Workflow execution history

### AI Agents
- Tool-assisted business workflows
- Product and policy retrieval
- Optional language model integration
- Response evaluation and feedback

### Voice Desk
- Browser-based voice interaction
- Speech recognition and text-to-speech
- Customer assistance and booking workflows

### Store Management
- Product and inventory management
- Order creation and processing
- Returns and restocking
- Sales tracking

### Customer Relationship Management
- Customer profiles
- Contact management
- Follow-up tracking
- Customer activity history

### Knowledge Base
- PDF and text document processing
- TF-IDF vector search
- Cosine similarity ranking
- Source-grounded answers
- Page-level references

### Business Automation
- Event-driven workflows
- Background job processing
- Retry mechanisms
- Signed webhook integration
- Human-in-the-loop approval

### Authentication & Collaboration
- Google OAuth integration
- Email authentication
- User profile management
- Workspace isolation
- Role-based access control

## System Architecture

```mermaid
flowchart TD
    A[Customer Inquiry] --> B[Sales Agent]
    B --> C[Inventory Search]
    B --> D[Knowledge Retrieval]
    C --> E[Response Draft]
    D --> E
    E --> F[Human Approval]
    F --> G[Order Processing]
    G --> H[Inventory Update]
    G --> I[Analytics]
    G --> J[Follow-up Automation]
```

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Backend | Next.js API Routes, Node.js |
| Database | PostgreSQL, Supabase |
| Authentication | Supabase Auth, Google OAuth |
| AI | Optional OpenAI and Ollama integration |
| Retrieval | TF-IDF, Cosine Similarity |
| Automation | Webhooks, Background Workers |
| DevOps | GitHub Actions |

## Getting Started

### Prerequisites

- Node.js 24
- npm
- Supabase project for connected mode

### Installation

```bash
npm ci
npm run dev
```

Open http://localhost:3000

Select **Try a live workflow** to explore the sandbox without configuring external providers.

### Environment Configuration

Copy `.env.example` to `.env.local` and configure the required environment variables.

For connected workspaces, initialize the database using `setup.sql` followed by `teams.sql`.

Keep all private credentials outside version control.

## Example Workflow

A customer submits the following inquiry.

> I need a hydrating moisturizer for dry skin under $30.

Aurix retrieves available inventory, identifies a matching product, prepares a response and presents it for review.

After approval, the user can create an order, update inventory and monitor the resulting sales activity.

## Testing

```bash
npm test
npm run build
```

The application includes 58 automated application checks.

External authentication, email delivery and live model inference require separate provider configuration and verification.

## Project Scope

The included LumiGlow workspace demonstrates business workflows using sample data and simulated transactions. Cloud persistence and external AI capabilities are configurable.

---

## Author

**Arooj Khan**  
Full Stack Developer | AI & Machine Learning Enthusiast

[GitHub](https://github.com/aroojkhan22) • [Portfolio](https://arooj-portfolio-ivory.vercel.app/)
