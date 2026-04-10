<![CDATA[# PersonaPay — Agentic Identity Licensing Protocol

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

## Screenshots

| Dashboard | Revenue Analytics | Agent Registry |
|-----------|------------------|----------------|
| Identity cards with on-chain proof | Daily HBAR chart + license table | Per-agent stats with block/unblock |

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
│   ├── main.py                        # FastAPI app entry point
│   ├── database.py                    # SQLModel schema (Identity, Transaction, AgentProfile, License)
│   ├── seed.py                        # Demo data seeder
│   ├── .env.example                   # Hedera credentials template
│   ├── routers/
│   │   ├── identities.py              # /identities — register, list, detail, threshold
│   │   ├── agents.py                  # /agent/request, /agent/batch, /agents registry
│   │   ├── licenses.py                # /licenses — list, verify, revoke, revenue analytics
│   │   └── transactions.py            # /transactions — TX log
│   └── services/
│       ├── hedera_service.py          # Real Hedera SDK + simulation fallback
│       ├── licensing_service.py       # Match → pay → issue license token
│       └── embedding_service.py       # Identity hash + embedding
│
├── frontend/
│   ├── app/
│   │   ├── page.tsx                   # Landing page
│   │   ├── dashboard/
│   │   │   ├── page.tsx               # Main dashboard
│   │   │   ├── agents/page.tsx        # Agent registry
│   │   │   ├── revenue/page.tsx       # Revenue analytics + license management
│   │   │   └── identity/[id]/page.tsx # Identity profile page
│   │   └── globals.css                # Design system tokens
│   ├── components/
│   │   ├── Navbar.tsx                 # Dynamic real/sim mode badge
│   │   ├── IdentityCard.tsx           # Card with anchor proof + HashScan link
│   │   ├── AgentSimulator.tsx         # Single + batch agent simulation
│   │   ├── RegisterForm.tsx           # Identity registration form
│   │   └── TxLog.tsx                  # Live transaction log
│   └── lib/
│       └── api.ts                     # All API types + axios client
│
└── README.md
```

---

## Quick Start

### Prerequisites

- Python 3.9+
- Node.js 18+
- A Hedera Testnet account *(optional — runs in simulation mode without one)*

---

### 1. Clone & set up the backend

```bash
cd backend

# Create virtual environment
python3 -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Seed demo data (creates SQLite DB + 3 identities)
python seed.py
```

### 2. Configure Hedera (optional — skip for simulation mode)

```bash
cp .env.example .env
# Edit .env with your credentials from https://portal.hedera.com/
```

```env
HEDERA_OPERATOR_ID=0.0.YOUR_ACCOUNT_ID
HEDERA_OPERATOR_KEY=302e020100300506032b657004220420YOUR_PRIVATE_KEY_HEX
HEDERA_NETWORK=testnet
```

> **Without `.env`:** The app runs in **SIMULATED TESTNET** mode (amber badge). All features work — TX IDs just aren't written to the real chain.  
> **With `.env`:** Flips to **REAL TESTNET** mode (green badge). Every registration and payment is a real on-chain transaction viewable on [HashScan](https://hashscan.io/testnet).

### 3. Start the backend

```bash
# From the backend/ directory with venv active
uvicorn main:app --reload --port 8000
```

API docs available at: http://localhost:8000/docs

### 4. Start the frontend

```bash
cd frontend
npm install
npm run dev
```

App available at: http://localhost:3000

---

## Key Features

### Identity Registration
- Upload a voice sample / face image / text snippet (or use demo mode)
- SHA-256 hash generated and anchored on Hedera Testnet
- Every identity gets a unique `anchor_tx_id` with HashScan explorer link

### Agent Request System
**Single mode** — simulate one AI agent requesting an identity license:
1. Embedding similarity check against the identity hash
2. If match score ≥ threshold → HBAR payment on Hedera Testnet
3. License token (UUID) issued with configurable TTL (default 24h)

**Batch / Stress Test mode** — simulate N agents (2–8) hitting the same identity simultaneously via `asyncio.gather`. Shows per-agent breakdown: match score, grant/reject, HBAR paid, HashScan link.

### License Token System
- Every granted license gets a `UUID` token + expiry timestamp
- `POST /licenses/verify` — agents call this to validate their token before use
- `POST /licenses/{token}/revoke` — creators can instantly revoke any license
- Per-identity configurable match threshold (`PATCH /identities/{id}/threshold`)

### Agent Registry
- All requesting agents tracked with: total requests, approval rate, HBAR spent
- Risk classification: low / medium / high
- Block/unblock any agent from the registry page

### Revenue Analytics
- Daily HBAR bar chart (7-day rolling)
- Top identities by revenue
- Top agents by spend
- Full license table with revoke controls

---

## API Reference

### Identities
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/identities/register` | Register identity + anchor on Hedera |
| `GET`  | `/identities/` | List all active identities |
| `GET`  | `/identities/{id}` | Full detail with usage history |
| `PATCH`| `/identities/{id}/price` | Update license price |
| `PATCH`| `/identities/{id}/threshold` | Update match threshold |
| `DELETE`| `/identities/{id}` | Deactivate identity |

### Agent Requests
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/agent/request` | Single agent licensing request |
| `POST` | `/agent/batch` | Concurrent multi-agent batch request |
| `GET`  | `/agent/known` | List known AI agent personas |

### Agents
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET`  | `/agents/` | All agent profiles with stats |
| `GET`  | `/agents/{name}` | Single agent profile |
| `PATCH`| `/agents/{name}/block` | Block/unblock an agent |

### Licenses
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET`  | `/licenses/` | All licenses (filterable) |
| `POST` | `/licenses/verify` | Verify a license token |
| `POST` | `/licenses/{token}/revoke` | Revoke a license |
| `GET`  | `/licenses/analytics/revenue` | Revenue analytics data |

---

## Database Schema

```
Identity          — owner, type, hash, embedding, price, threshold, anchor_tx_id
Transaction       — payer_agent, identity_id, amount_hbar, match_score, status
AgentProfile      — per-agent stats (requests, approvals, HBAR spent, blocked)
License           — token (UUID), identity_id, agent_name, expires_at, use_count
```

---

## Hedera Integration Details

### Real mode (`.env` configured)
- **Identity anchoring**: `TransferTransaction` to self with SHA-256 hash in memo field
- **License payments**: `TransferTransaction` from operator to creator account
- **SDK**: `hiero-sdk-python 0.1.0` (the official Hedera Python SDK)
- **Network**: Hedera Testnet — free, no real money

### Simulation mode (no `.env`)
- Generates realistic Hedera TX ID format (`account@epoch.nanos`)
- Simulates 2–4s consensus latency
- HashScan URLs are structurally valid (but TX won't be found on-chain)
- 97% success rate simulation

The app auto-detects which mode is active. The navbar badge shows:
- 🟡 **SIMULATED TESTNET** — no credentials
- 🟢 **REAL TESTNET** — real on-chain transactions

---

## Running in Production

For a hackathon demo or staging deployment:

```bash
# Backend
cd backend
gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000

# Frontend
cd frontend
npm run build
npm start
```

Or use the provided `docker-compose.yml` *(coming in Phase 5)*.

---

## Roadmap

| Phase | Status | Description |
|-------|--------|-------------|
| **Phase 1** | ✅ Done | FastAPI + Next.js scaffold, identity registration |
| **Phase 2** | ✅ Done | Hedera anchoring, identity profile page, seed script |
| **Phase 3** | ✅ Done | Agent registry, batch requests, per-identity threshold |
| **Phase 4** | ✅ Done | License tokens, revenue analytics, revocation |
| **Phase 5** | 🔜 Next | Docker, HCS topic anchoring, mobile responsive, deploy |

---

## License

MIT — See [LICENSE](LICENSE)

---

*Built for the agentic economy. Identity is programmable.*
]]>
