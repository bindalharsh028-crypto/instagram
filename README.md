# FlowGram — Open-Source Instagram Automation SaaS Platform

A 100% free, self-hosted, multi-tenant **ManyChat alternative** built with **Next.js App Router**, **TypeScript**, **Tailwind CSS**, **React Flow (`@xyflow/react`)**, **Prisma ORM (SQLite)**, **bcryptjs**, and **jose (JWT)**.

## Key Features
- **Multi-Tenant Authentication**: `/register` & `/login` with `bcryptjs` password hashing and HTTP-only JWT session cookies. Automatically seeds a Demo Instagram account (`@*_studio_demo`) and 3 pre-built automation flows on signup.
- **Visual Drag-and-Drop Flow Builder** (`/dashboard/builder/[id]`): Powered by `@xyflow/react` with custom **Trigger**, **Condition**, **Delay**, **Send DM**, and **Tag Contact** nodes, live node inspector, and one-click save.
- **Live Demo & Webhook Simulator** (`/dashboard/simulator`): Split-screen simulator with real-time execution trace and an Instagram DM phone preview to test Comment-to-DM, Keyword DM, and Story Reply flows before connecting Meta.
- **Official Meta Instagram Graph API v25.0+**:
  - `GET /api/webhooks/instagram` — `hub.mode=subscribe` & `hub.verify_token` verification.
  - `POST /api/webhooks/instagram` — `X-Hub-Signature-256` HMAC SHA-256 verification and async flow execution.
  - Instagram Login OAuth callback (`/api/meta/oauth/callback`) and Long-Lived Token connection (`/dashboard/settings`).
  - Respects Instagram's 24-hour messaging window and Private Reply (`comment_id`) endpoint.
- **CRM & Unified Inbox**: Real-time KPIs (`/dashboard`), Contacts & Leads (`/dashboard/contacts`), Unified DM Inbox (`/dashboard/inbox`), and Execution Logs (`/dashboard/logs`).

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env

# 3. Push SQLite schema & generate Prisma client
npx prisma db push
npx prisma generate

# 4. Run development server
npm run dev
```

Open `http://localhost:3000`, create a free workspace, and test your automations immediately in **Live Simulator**.
