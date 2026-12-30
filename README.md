<p align="center">
  <img src="assets/sapadesk-banner.jpg" alt="SapaDesk - RAG Customer Support SaaS" width="100%" />
</p>

<h1 align="center">SapaDesk</h1>

<p align="center">
  <strong>RAG-Based AI Customer Support SaaS</strong><br />
  Grounded document Q&amp;A with source citations, isolated single-line embeddable chat widget, and a zero-friction Admin Sandbox running 100% on free-tier infrastructure.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Status-Portfolio_Project-1C1B18?style=flat-square" alt="Portfolio Project" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Next.js-App_Router-1C1B18?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/Neon-PostgreSQL_+_pgvector-14532D?style=flat-square&logo=postgresql&logoColor=white" alt="Neon PostgreSQL + pgvector" />
  <img src="https://img.shields.io/badge/Drizzle-ORM-14532D?style=flat-square" alt="Drizzle ORM" />
  <img src="https://img.shields.io/badge/Gemini_API-Free_Tier-C2410C?style=flat-square&logo=googlegemini&logoColor=white" alt="Gemini API" />
  <img src="https://img.shields.io/badge/Vitest-42_Passed-15803D?style=flat-square&logo=vitest&logoColor=white" alt="Vitest" />
  <img src="https://img.shields.io/badge/License-MIT-C2410C?style=flat-square" alt="MIT License" />
</p>

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [System Architecture](#system-architecture)
- [Project Structure](#project-structure)
- [Key Engineering Highlights](#key-engineering-highlights)
- [Prerequisites & Quick Start](#prerequisites--quick-start)
- [Environment Variables](#environment-variables)
- [API Reference](#api-reference)
- [2-Minute Demo Walkthrough](#2-minute-demo-walkthrough)
- [Testing & Verification](#testing--verification)
- [Engineering Trade-offs](#engineering-trade-offs)
- [Deployment](#deployment-100-free-forever-no-credit-card)
- [Roadmap](#roadmap)
- [Documentation](#documentation)
- [Author & Contact](#author--contact)
- [License](#license)

---

## Overview

**SapaDesk** is a full-stack AI Customer Support SaaS portfolio project built with Next.js (App Router), Neon Serverless PostgreSQL (`pgvector`), Drizzle ORM, and Google Gemini API. Instead of shipping a generic ChatGPT wrapper, SapaDesk solves real product-engineering challenges behind business support assistants: grounding every reply strictly in uploaded FAQs and documents (RAG), surfacing verifiable source citations, refusing out-of-scope or ungrounded queries honestly, isolating embeddable widget styles via `iframe`, and protecting public endpoints with sliding-window rate limiting.

To make evaluation effortless for recruiters and prospective clients, SapaDesk ships with pre-seeded **Kopi Senja Roastery** demo data (menu, pricing, store hours, locations, ordering/delivery rules, promos, and refund policies). Visitors can test the live floating chat widget, open the **Admin Sandbox** with no signup wall, add a new FAQ, and immediately see the bot retrieve and cite that new document.

> **Language Note:** End-user interface copy, labels, and demo store data are written in **Bahasa Indonesia** to reflect local UMKM/F&B customer service workflows, while source code, API contracts, and technical documentation are written for developers.

---

## Features

### Embeddable Chat Widget (`/widget/[botId]` & `public/widget.js`)
- **Single-Line Embed Loader:** `<script src=".../widget.js" data-bot-id="demo-kopi-senja" async></script>` mounts a floating `56px x 56px` launcher and an isolated `<iframe>` (`4.2 KB`, zero CSS collisions with host sites).
- **Streaming Grounded Answers:** Token-by-token responses powered by Vercel AI SDK + Gemini, paired with `Sumber: <Document Title>` citation chips.
- **Honest Fallback:** When vector similarity search finds no chunks meeting the `0.65` cosine threshold, the assistant returns a transparent fallback message without hallucinating.
- **Quick Prompts, Feedback & Accessibility:** Up to 3 quick-start prompts in empty state, thumbs up/down feedback persisted to PostgreSQL, session reset, `Escape`-to-close via `postMessage`, `prefers-reduced-motion` support, and automatic WCAG AA text contrast for custom brand accent colors.

### Admin Dashboard Sandbox (`/dashboard`)
- **Overview (`/dashboard`):** Live counts of active documents, total conversations, positive/negative feedback ratio (`tabular-nums`), and recent conversation history computed directly from Neon.
- **Knowledge Base Manager (`/dashboard/knowledge`):** Add FAQs via form or upload `.txt`, `.md`, and `.pdf` files (up to 2 MB, capped at 10 docs in demo sandbox). Automatic text extraction (`unpdf`), overlapping chunking (`500` chars / `80` overlap), 768-dim embedding generation, status badges (`Siap dipakai`, `Memproses`, `Gagal`), edit/re-index, and cascade delete.
- **Conversation Logs (`/dashboard/conversations`):** Master-detail viewer with feedback filtering (`Semua`, `Terbantu`, `Kurang tepat`) and cited sources per assistant message.
- **Bot & Widget Settings (`/dashboard/settings`):** Live split-screen preview to customize bot name, welcome message, tone (`Ramah Santai` / `Profesional Formal`), quick prompts, and widget accent color.
- **Embed Code Generator (`/dashboard/embed`):** Copyable `<script>` snippet in `IBM Plex Mono` with installation instructions.
- **Sandbox Reset:** One-click **Reset Data Demo** restores Kopi Senja Roastery seed data cleanly.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js (App Router) + TypeScript |
| **Styling & Icons** | Tailwind CSS + 3-layer CSS custom properties (`Light` & `Dark` themes) + Phosphor Icons |
| **Typography** | `Plus Jakarta Sans` (UI) + `IBM Plex Mono` (code & technical metadata) |
| **Database & Vector** | Neon Serverless PostgreSQL + `pgvector` (768-dim HNSW index) + Drizzle ORM |
| **AI & RAG** | Vercel AI SDK (`ai`, `@ai-sdk/google`), Gemini `text-embedding-004` & `gemini-2.0-flash`, `unpdf` |
| **Validation & Protection** | Zod schemas + Sliding-window rate limiter (Upstash Redis optional, in-memory fallback) |
| **Testing** | Vitest + Testing Library |

---

## System Architecture

```mermaid
flowchart LR
    subgraph Client["Client Surfaces"]
        Landing["Landing & Demo (/)"]
        Admin["Admin Dashboard (/dashboard)"]
        External["Host Website + widget.js"]
        Widget["Chat Widget (/widget/botId)"]
        External -->|"isolated iframe + postMessage"| Widget
    end

    subgraph Server["Next.js Server (Vercel Free Tier)"]
        ChatAPI["POST /api/chat (Streaming)"]
        KBAPI["/api/knowledge (Ingest & CRUD)"]
        SettingsAPI["/api/bot/settings"]
        LogsAPI["/api/conversations"]
        Limiter["Rate Limiter (15 req / 10m)"]
    end

    subgraph Data["Database & AI (Free Tier)"]
        Neon[("Neon PostgreSQL + pgvector")]
        Gemini["Google Gemini API (LLM + Embedding)"]
    end

    Widget --> Limiter --> ChatAPI
    Admin --> KBAPI
    Admin --> SettingsAPI
    Admin --> LogsAPI

    ChatAPI -->|"1. Embed query"| Gemini
    ChatAPI -->|"2. Cosine similarity >= 0.65"| Neon
    ChatAPI -->|"3. Stream grounded answer"| Gemini
    ChatAPI -->|"4. Persist logs & citations"| Neon

    KBAPI -->|"Extract + Chunk + Embed"| Gemini
    KBAPI -->|"Store documents & chunks"| Neon
    SettingsAPI --> Neon
    LogsAPI --> Neon
```

---

## Project Structure

```text
├── assets/
│   └── sapadesk-banner.jpg         # README hero banner
├── docs/
│   ├── PRD.md                      # Product Requirements Document
│   ├── SYSTEM-DESIGN.md            # Architecture, RAG pipeline, schema & API contract
│   ├── DESIGN-SYSTEM.md            # 3-layer tokens, typography, component specs & a11y rules
│   └── superpowers/plans/          # Task-by-task MVP implementation plan
├── public/
│   └── widget.js                   # Standalone <5KB embeddable widget loader
├── src/
│   ├── app/
│   │   ├── page.tsx                # Landing & Kopi Senja interactive demo showcase
│   │   ├── widget/[botId]/         # Isolated chat widget route
│   │   ├── dashboard/              # 5 Admin Dashboard routes
│   │   └── api/                    # 8 REST & streaming API endpoints
│   ├── components/
│   │   ├── ui/                     # Accessible design-system primitives
│   │   ├── dashboard/              # Shell, KnowledgeManager, ConversationViewer, SettingsEditor, EmbedPanel
│   │   └── widget/                 # ChatWidget, FloatingWidget, MessageBubble, SourceChips
│   ├── db/                         # Neon + Drizzle client, pgvector schema, Kopi Senja seed
│   ├── lib/                        # chunking, extract, rag, rate-limit, contrast, validation
│   └── styles/tokens.css           # Layer 1-3 CSS tokens (Light + Dark modes)
└── tests/                          # 42 Vitest unit & API route handler tests
```

---

## Key Engineering Highlights

- **Strict Grounding & Anti-Injection Boundaries:** Retrieved chunks are wrapped in explicit `<knowledge_base>` boundaries with a `0.65` cosine similarity threshold (`top_k = 5`). Zero matching chunks bypass LLM generation completely and return a deterministic honest fallback with empty `sources`.
- **Automatic WCAG AA Contrast for Custom Brand Colors:** `src/lib/contrast.ts` computes relative luminance on any hex accent color picked in Admin Settings and automatically switches foreground button/bubble text between `#FFFFFF` and `#1C1B18`.
- **Zero-Collision Embeddable Widget (`4.2 KB`):** `public/widget.js` injects only a minimal launcher button and an isolated `<iframe>`, communicating open/close state over origin-checked `window.postMessage` while respecting `prefers-reduced-motion`.
- **Zero-Pause Free-Tier Portfolio Database:** Uses Neon Serverless PostgreSQL + `pgvector` so idle demo databases scale to zero and auto-wake on request without manual unpausing.

---

## Prerequisites & Quick Start

- **Node.js** 20+ (tested on Node v22.16.0)
- **Neon PostgreSQL** database with `pgvector` enabled
- **Google AI Studio** API key (`GEMINI_API_KEY`)

```bash
# 1. Clone repository
git clone https://github.com/sensussandi/sapadesk.git
cd sapadesk

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env.local
# Fill in DATABASE_URL (Neon) and GEMINI_API_KEY (Google AI Studio)

# 4. Push Drizzle schema (pgvector) and seed Kopi Senja Roastery demo data
npx drizzle-kit push
npx tsx src/db/seed.ts

# 5. Start development server
npm run dev
```

Open `http://localhost:3000` to view the interactive demo showcase, or `http://localhost:3000/dashboard` for the Admin Sandbox.

---

## Environment Variables

| Variable | Required | Scope | Description |
| :--- | :---: | :--- | :--- |
| `DATABASE_URL` | Yes | Server only | Neon PostgreSQL pooled connection string (`postgresql://...?sslmode=require`) |
| `GEMINI_API_KEY` | Yes | Server only | Google AI Studio API key for `text-embedding-004` and `gemini-2.0-flash` |
| `UPSTASH_REDIS_REST_URL` | No | Server only | Optional Upstash Redis REST URL for distributed rate limiting (falls back to in-memory limiter if omitted) |
| `UPSTASH_REDIS_REST_TOKEN` | No | Server only | Optional Upstash Redis REST token |

---

## API Reference

| Endpoint | Method | Purpose |
| :--- | :---: | :--- |
| `/api/chat` | `POST` | Validates input (<= 500 chars), checks rate limit (`429`), runs RAG search, streams response with `X-Conversation-Id`, `X-Message-Id`, and `X-Sources` headers |
| `/api/knowledge` | `GET`, `POST` | Lists documents or ingests FAQ text / `.txt`, `.md`, `.pdf` (<= 2 MB, max 10 docs in demo) |
| `/api/knowledge/[id]` | `PATCH`, `DELETE` | Updates & re-embeds a document, or deletes document and cascades its chunks |
| `/api/bot/settings` | `GET`, `PATCH` | Reads or updates bot name, welcome message, tone, quick prompts, and widget accent color |
| `/api/conversations` | `GET` | Lists conversations with optional `?feedback=up\|down` filter |
| `/api/conversations/[id]` | `GET` | Returns full ordered message thread with citations and feedback |
| `/api/messages/[id]/feedback` | `PATCH` | Persists `up`, `down`, or `null` feedback on an assistant message |
| `/api/demo/reset` | `POST` | Resets `demo-kopi-senja` sandbox back to initial seed documents |

---

## 2-Minute Demo Walkthrough

1. Open `/` and click **Uji Widget Demo** (or the floating button at bottom right).
2. Ask: *"Kopi apa yang tidak terlalu manis dan harganya di bawah 35 ribu?"* Observe streaming text and the `Sumber: Menu Minuman & Harga` citation chip.
3. Click **Buka Admin Sandbox** (`/dashboard/knowledge`) and add a new FAQ (for example, a weekend discount promo). Wait for its badge to show **Siap dipakai**.
4. Return to the widget and ask about the weekend promo. The bot immediately answers using your newly indexed FAQ and cites its title.
5. Visit `/dashboard/conversations` to inspect the logged thread and `/dashboard/embed` to copy the single-line embed `<script>`.

---

## Testing & Verification

```bash
# Run unit & API route test suite
npx vitest run

# TypeScript strict check
npx tsc --noEmit

# Production build check
npm run build
```

**Verified results:**
- **42/42 Vitest tests passing** across 7 test files (`contrast`, `seed-data`, `chunking`, `extract`, `rag`, `rate-limit`, and `api-routes`, including 429 rate-limit, zero-chunk fallback, corrupted/oversized PDF rejection, and WCAG contrast auto-switching).
- `npx tsc --noEmit` exits cleanly with 0 errors.
- `npm run build` succeeds for all static and dynamic routes.
- `public/widget.js` verified at **4,276 bytes** (under the 5 KB budget) with clean syntax (`node --check`).

---

## Engineering Trade-offs

- **Neon PostgreSQL + `pgvector` over a dedicated vector database (Pinecone/Qdrant):** Keeps relational data (`bots`, `documents`, `conversations`, `messages`) and vector chunks in one transactional database with cascade deletes and zero extra hosting accounts.
- **RAG over model fine-tuning:** Business menus, prices, and promos change daily. RAG lets store owners edit one FAQ row and update bot knowledge in seconds without retraining.
- **Isolated `<iframe>` loader over Shadow DOM widget:** Guarantees zero CSS/font bleed on arbitrary client websites and keeps `public/widget.js` under 5 KB.
- **Optional Upstash Redis with in-memory fallback:** Supports zero-extra-config local runs and hobby deployments while remaining ready to switch to distributed Redis rate limiting via two env vars.

---

## Deployment (100% Free Forever, No Credit Card)

1. **Database ([Neon](https://console.neon.tech)):** Create a free PostgreSQL project, run `CREATE EXTENSION IF NOT EXISTS vector;`, and copy the pooled `DATABASE_URL`.
2. **LLM & Embeddings ([Google AI Studio](https://aistudio.google.com)):** Generate a free `GEMINI_API_KEY`.
3. **Web & API ([Vercel](https://vercel.com/new)):** Import `sensussandi/sapadesk`, add `DATABASE_URL` and `GEMINI_API_KEY` in Environment Variables, and deploy.
4. **Initialize Schema & Seed:** Run `DATABASE_URL="..." GEMINI_API_KEY="..." npx drizzle-kit push && npx tsx src/db/seed.ts` once to populate the Kopi Senja Roastery demo.

---

## Roadmap

- Multi-tenant authentication and per-business workspace isolation.
- Email/webhook escalation when visitors receive fallback answers.
- WhatsApp Business & Telegram channel connectors.
- Scheduled daily sandbox auto-reset cron job.

---

## Documentation

- [Product Requirements Document (`docs/PRD.md`)](docs/PRD.md)
- [System Architecture & Setup (`docs/SYSTEM-DESIGN.md`)](docs/SYSTEM-DESIGN.md)
- [Design System & Accessibility Spec (`docs/DESIGN-SYSTEM.md`)](docs/DESIGN-SYSTEM.md)
- [MVP Implementation Plan (`docs/superpowers/plans/2026-12-30-sapadesk-mvp.md`)](docs/superpowers/plans/2026-12-30-sapadesk-mvp.md)

---

## Author & Contact

- **Project Status:** Full-Stack Portfolio Project
- **Author:** Sensus Sandi
- **GitHub:** [@sensussandi](https://github.com/sensussandi)
- **Email:** sensussandi74@gmail.com

Feel free to open an issue on GitHub or reach out via email for questions, feedback, or collaboration.

---

## License

This project is licensed under the [MIT License](LICENSE).
