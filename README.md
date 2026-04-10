# PersonaPay — Agentic Identity Licensing Protocol

> **AI agents must pay before they use your voice, face, or likeness.**
> Built on Hedera Testnet · FastAPI · Next.js · Real on-chain transactions.

[![Hedera Testnet](https://img.shields.io/badge/Blockchain-Hedera%20Testnet-00ADED?logo=hedera)](https://hashscan.io/testnet)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?logo=fastapi)](https://fastapi.tiangolo.com)
[![Next.js](https://img.shields.io/badge/Frontend-Next.js%2016-000000?logo=nextdotjs)](https://nextjs.org)
[![Python](https://img.shields.io/badge/Python-3.9+-3776AB?logo=python)](https://python.org)
[![License](https://img.shields.io/badge/License-MIT-blue)](LICENSE)

---

## What is PersonaPay?

PersonaPay is a protocol that makes AI agents **ask permission and pay HBAR** before using a person's identity — their voice, face, or text style. Every license grant is a real transaction on the **Hedera Testnet**, anchored with a verifiable hash and viewable on HashScan.

This is not a wallet app. This is the **access control layer for the agentic economy**.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | Next.js 16 (App Router, TypeScript, Tailwind CSS, Framer Motion) |
| **Backend** | FastAPI + SQLModel + SQLite |
| **Blockchain** | Hedera Testnet via `hiero-sdk-python` |
| **Identity** | SHA-256 hash + cosine-similarity embeddings |
| **Auth** | Mock wallet ID (no signup required for demo) |

---

## Project Structure

```
PersonaPay/
├── backend/
│   ├── main.py                        # FastAPI entry point
│   ├── database.py                    # SQLModel schema
│   ├── seed.py                        # Demo data seeder
│   ├── .env.example                   # Hedera credentials template
│   ├── routers/
│   │   ├── identities.py
│   │   ├── agents.py
│   │   ├── licenses.py
│   │   └── transactions.py
│   └── services/
│       ├── hedera_service.py          # Real Hedera SDK + sim fallback
│       ├── licensing_service.py
│       └── embedding_service.py
│
├── frontend/
│   ├── app/
│   │   ├── page.tsx                   # Landing page
│   │   └── dashboard/
│   │       ├── page.tsx               # Main dashboard
│   │       ├── agents/page.tsx        # Agent registry
│   │       ├── revenue/page.tsx       # Revenue analytics
│   │       └── identity/[id]/page.tsx # Identity profile
│   ├── components/
│   │   ├── Navbar.tsx
│   │   ├── IdentityCard.tsx
│   │   ├── AgentSimulator.tsx
│   │   ├── RegisterForm.tsx
│   │   └── TxLog.tsx
│   └── lib/api.ts
│
├── README.md
└── VISION.md
```

---

## Quick Start

### Prerequisites

- Python 3.9+
- Node.js 18+
- A Hedera Testnet account *(optional — runs in simulation mode without one)*

---

### 1. Backend setup

```bash
cd backend

python3 -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate

pip install -r requirements.txt

# Seed 3 demo identities
python seed.py
```

### 2. Configure Hedera (optional)

```bash
cp .env.example .env
# Fill in your credentials from https://portal.hedera.com/
```

```env
HEDERA_OPERATOR_ID=0.0.YOUR_ACCOUNT_ID
HEDERA_OPERATOR_KEY=302e020100300506032b657004220420YOUR_PRIVATE_KEY_HEX
HEDERA_NETWORK=testnet
```

> **Without `.env`** — runs in **SIMULATED TESTNET** mode (amber badge). All features work, TX IDs are not written to the real chain.
>
> **With `.env`** — flips to **REAL TESTNET** mode (green badge). Every registration and payment is a real on-chain transaction viewable on [HashScan](https://hashscan.io/testnet).

### 3. Start the backend

```bash
uvicorn main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

### 4. Start the frontend

```bash
cd frontend
npm install
npm run dev
```

App: http://localhost:3000

---

## Key Features

### Identity Registration
- Upload voice, face, or text (or skip to demo mode)
- SHA-256 hash anchored on Hedera Testnet
- Every identity gets a `anchor_tx_id` with HashScan explorer link

### Agent Request System

**Single mode** — one AI agent requests a license:
1. Embedding similarity check
2. If match score ≥ threshold → HBAR payment on Hedera
3. License token (UUID) issued with 24h TTL

**Batch / Stress Test** — N agents (2–8) hit the same identity simultaneously via `asyncio.gather`. Shows per-agent breakdown.

### License Token System
- Every grant = UUID token + expiry timestamp
- `POST /licenses/verify` — agents validate their token before each use
- `POST /licenses/{token}/revoke` — creators revoke instantly
- Per-identity configurable match threshold

### Agent Registry
- Per-agent stats: requests, approval rate, HBAR spent
- Risk classification: low / medium / high
- Block/unblock any agent

### Revenue Analytics
- 7-day HBAR bar chart
- Top identities by revenue
- Top agents by spend
- Full license table with revoke controls

---

## API Reference

### Identities

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/identities/register` | Register + anchor on Hedera |
| `GET` | `/identities/` | List active identities |
| `GET` | `/identities/{id}` | Detail + usage history |
| `PATCH` | `/identities/{id}/price` | Update price |
| `PATCH` | `/identities/{id}/threshold` | Update match threshold |
| `DELETE` | `/identities/{id}` | Deactivate |

### Agent Requests

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/agent/request` | Single agent request |
| `POST` | `/agent/batch` | Concurrent batch request |
| `GET` | `/agent/known` | List known agent personas |

### Agents

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/agents/` | All agent profiles |
| `GET` | `/agents/{name}` | Single profile |
| `PATCH` | `/agents/{name}/block` | Block/unblock |

### Licenses

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/licenses/` | All licenses |
| `POST` | `/licenses/verify` | Verify token |
| `POST` | `/licenses/{token}/revoke` | Revoke |
| `GET` | `/licenses/analytics/revenue` | Revenue data |

---

## Database Schema

```
Identity      — owner, type, hash, embedding, price, threshold, anchor_tx_id
Transaction   — payer_agent, identity_id, amount_hbar, match_score, status
AgentProfile  — per-agent stats (requests, approvals, HBAR spent, blocked)
License       — token (UUID), identity_id, agent_name, expires_at, use_count
```

---

## Hedera Integration

### Real mode (`.env` configured)
- **Identity anchoring**: `TransferTransaction` to self with hash in memo
- **License payments**: `TransferTransaction` from operator to creator
- **SDK**: `hiero-sdk-python 0.1.0`
- **Network**: Hedera Testnet — free, no real money

### Simulation mode (no `.env`)
- Generates realistic TX ID format (`account@epoch.nanos`)
- Simulates 2–4s consensus latency
- HashScan URLs are structurally valid

The navbar badge reflects the live mode:
- 🟡 **SIMULATED TESTNET** — no credentials configured
- 🟢 **REAL TESTNET** — live on-chain transactions

---

## Roadmap

| Phase | Status | Description |
|-------|--------|-------------|
| Phase 1 | ✅ Done | FastAPI + Next.js scaffold, identity registration |
| Phase 2 | ✅ Done | Hedera anchoring, identity profile page, seed script |
| Phase 3 | ✅ Done | Agent registry, batch requests, per-identity threshold |
| Phase 4 | ✅ Done | License tokens, revenue analytics, revocation |
| Phase 5 | 🔜 Next | Docker, HCS topic anchoring, mobile responsive, deploy |

---

## License

MIT

---

*Built for the agentic economy. Identity is programmable.*
