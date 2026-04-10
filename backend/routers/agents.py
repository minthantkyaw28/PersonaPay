"""
Agents Router — Phase 3
GET  /agents/           — list all agent profiles with stats
GET  /agents/{name}     — single agent profile
POST /agent/request     — single agent request
POST /agent/batch       — multiple agents hit one identity simultaneously
PATCH /agents/{name}/block  — block/unblock an agent
"""
import asyncio
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlmodel import Session, select

from database import AgentProfile, Identity, get_session
from services.licensing_service import process_agent_request
from services.hedera_service import get_agent_account

router = APIRouter(prefix="/agent", tags=["agent"])
agents_router = APIRouter(prefix="/agents", tags=["agents"])

# ── Known agent personas for the simulator ─────────────────
KNOWN_AGENTS = [
    {"name": "Aria-v2 (ElevenLabs Agent)", "type": "voice-clone", "risk": "low"},
    {"name": "SynthVoice-GPT",             "type": "voice-clone", "risk": "low"},
    {"name": "CloneAI Assistant",          "type": "voice-clone", "risk": "medium"},
    {"name": "MetaVoice-3",               "type": "face-swap",   "risk": "medium"},
    {"name": "VocalMind AI",              "type": "voice-clone", "risk": "low"},
    {"name": "DeepFake Studio v4",        "type": "face-swap",   "risk": "high"},
    {"name": "StyleGPT Writer",           "type": "text-style",  "risk": "low"},
    {"name": "NeuralVox Pro",             "type": "voice-clone", "risk": "medium"},
]


# ── Request bodies ─────────────────────────────────────────
class AgentRequestBody(BaseModel):
    agent_name: str
    identity_id: int
    sample_b64: Optional[str] = None


class BatchRequestBody(BaseModel):
    identity_id: int
    agent_names: Optional[List[str]] = None   # if None, picks random agents
    count: int = 3                             # how many simultaneous agents


# ── Single request ──────────────────────────────────────────
@router.post("/request")
async def agent_request(
    body: AgentRequestBody,
    session: Session = Depends(get_session),
):
    sample_data = None
    if body.sample_b64:
        import base64
        sample_data = base64.b64decode(body.sample_b64)

    result = await process_agent_request(
        session=session,
        agent_name=body.agent_name,
        identity_id=body.identity_id,
        sample_data=sample_data,
    )
    return result


# ── Batch request ───────────────────────────────────────────
@router.post("/batch")
async def batch_agent_request(
    body: BatchRequestBody,
    session: Session = Depends(get_session),
):
    """
    Phase 3: Multiple agents request the same identity simultaneously.
    Runs all requests concurrently using asyncio.gather.
    """
    identity = session.get(Identity, body.identity_id)
    if not identity or not identity.is_active:
        raise HTTPException(status_code=404, detail="Identity not found")

    # Pick agents
    if body.agent_names:
        agents = body.agent_names[: body.count]
    else:
        import random
        pool = [a["name"] for a in KNOWN_AGENTS]
        agents = random.sample(pool, min(body.count, len(pool)))

    # Run all requests concurrently
    async def single(agent_name: str):
        # Each gets its own DB session to avoid conflicts
        from sqlmodel import Session as S
        from database import engine
        with S(engine) as s:
            return await process_agent_request(s, agent_name, body.identity_id)

    results = await asyncio.gather(*[single(a) for a in agents])

    summary = {
        "identity_id": body.identity_id,
        "identity_name": identity.owner_name,
        "agents_count": len(agents),
        "granted": sum(1 for r in results if r["license_granted"]),
        "rejected": sum(1 for r in results if not r["license_granted"]),
        "total_hbar": sum(r["transaction"]["amount_hbar"] for r in results if r.get("transaction")),
        "results": [
            {
                "agent": r["agent"],
                "license_granted": r["license_granted"],
                "match_score": r["match_score"],
                "reason": r["reason"],
                "tx_id": r["transaction"]["tx_id"] if r.get("transaction") else None,
                "amount_hbar": r["transaction"]["amount_hbar"] if r.get("transaction") else 0,
                "hashscan_url": r["transaction"]["hashscan_url"] if r.get("transaction") else None,
            }
            for r in results
        ],
    }
    return summary


# ── Known agents list ───────────────────────────────────────
@router.get("/known")
async def list_known_agents():
    """Return the list of known AI agent personas for the simulator."""
    return KNOWN_AGENTS


# ── Agent profiles ──────────────────────────────────────────
@agents_router.get("/")
async def list_agents(session: Session = Depends(get_session)):
    agents = session.exec(select(AgentProfile).order_by(AgentProfile.total_requests.desc())).all()
    return [_serialize_agent(a) for a in agents]


@agents_router.get("/{agent_name}")
async def get_agent(agent_name: str, session: Session = Depends(get_session)):
    agent = session.exec(
        select(AgentProfile).where(AgentProfile.agent_name == agent_name)
    ).first()
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return _serialize_agent(agent)


@agents_router.patch("/{agent_name}/block")
async def toggle_block_agent(
    agent_name: str,
    blocked: bool,
    session: Session = Depends(get_session),
):
    agent = session.exec(
        select(AgentProfile).where(AgentProfile.agent_name == agent_name)
    ).first()
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    agent.is_blocked = blocked
    session.add(agent)
    session.commit()
    return {"message": f"Agent {'blocked' if blocked else 'unblocked'}", "agent": agent_name}


def _serialize_agent(a: AgentProfile) -> dict:
    approval_rate = (
        round(a.approved_requests / a.total_requests * 100, 1)
        if a.total_requests > 0 else 0
    )
    return {
        "id": a.id,
        "agent_name": a.agent_name,
        "hedera_account": a.hedera_account,
        "agent_type": a.agent_type,
        "total_requests": a.total_requests,
        "approved_requests": a.approved_requests,
        "rejected_requests": a.rejected_requests,
        "approval_rate": approval_rate,
        "total_hbar_spent": round(a.total_hbar_spent, 4),
        "first_seen": a.first_seen.isoformat(),
        "last_seen": a.last_seen.isoformat(),
        "is_blocked": a.is_blocked,
    }
