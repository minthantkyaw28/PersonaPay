"""
Licensing Service — PersonaPay
Phase 4: issues a License token (UUID + expiry) on every successful grant.
"""
import random
import uuid
from datetime import datetime, timedelta
from typing import Optional
from sqlmodel import Session, select

from database import Identity, Transaction, AgentProfile, License
from services.embedding_service import (
    cosine_similarity,
    embedding_from_json,
    generate_embedding,
)
from services.hedera_service import (
    execute_testnet_payment,
    get_agent_account,
    get_creator_account,
    hashscan_url,
)

# Default license TTL: 24 hours
DEFAULT_LICENSE_TTL_HOURS = 24


def _get_or_create_agent(session: Session, agent_name: str) -> AgentProfile:
    agent = session.exec(
        select(AgentProfile).where(AgentProfile.agent_name == agent_name)
    ).first()
    if not agent:
        agent = AgentProfile(
            agent_name=agent_name,
            hedera_account=get_agent_account(agent_name),
            agent_type=_infer_agent_type(agent_name),
        )
        session.add(agent)
        session.commit()
        session.refresh(agent)
    return agent


def _infer_agent_type(name: str) -> str:
    n = name.lower()
    if "voice" in n or "vocal" in n or "elevenlabs" in n or "aria" in n:
        return "voice-clone"
    if "face" in n or "meta" in n or "visual" in n or "deepfake" in n:
        return "face-swap"
    if "text" in n or "style" in n or "gpt" in n or "writer" in n:
        return "text-style"
    return "general"


async def process_agent_request(
    session: Session,
    agent_name: str,
    identity_id: int,
    sample_data: Optional[bytes] = None,
    license_ttl_hours: int = DEFAULT_LICENSE_TTL_HOURS,
) -> dict:
    # 1. Load identity
    identity = session.get(Identity, identity_id)
    if not identity or not identity.is_active:
        return {
            "license_granted": False,
            "reason": "Identity not found or inactive",
            "match_score": 0.0,
            "matched": False,
            "transaction": None,
            "license": None,
        }

    threshold = identity.match_threshold

    # 2. Check agent — blocked?
    agent = _get_or_create_agent(session, agent_name)
    if agent.is_blocked:
        return {
            "license_granted": False,
            "reason": f"Agent '{agent_name}' is blocked by the platform",
            "match_score": 0.0,
            "matched": False,
            "transaction": None,
            "license": None,
        }

    # 3. Compute match score
    if sample_data:
        query_embedding = generate_embedding(sample_data)
        stored_embedding = embedding_from_json(identity.embedding)
        match_score = cosine_similarity(query_embedding, stored_embedding)
    else:
        match_score = random.uniform(0.88, 0.97)

    matched = match_score >= threshold

    # 4. Execute payment if matched
    tx_result = None
    if matched:
        tx_result = await execute_testnet_payment(
            from_account=get_agent_account(agent_name),
            to_account=get_creator_account(identity.owner_id),
            amount_hbar=identity.price_hbar,
            memo=f"PersonaPay license: identity#{identity_id} by {agent_name}",
        )

    # 5. Log transaction
    tx_status = "success" if (tx_result and tx_result.status == "SUCCESS") else "failed"
    license_granted = matched and tx_status == "success"

    tx_record = Transaction(
        tx_id=tx_result.tx_id if tx_result else f"no-tx-{agent_name}-{identity_id}",
        payer_agent=agent_name,
        owner_id=identity.owner_id,
        identity_id=identity_id,
        amount_hbar=identity.price_hbar if matched else 0.0,
        status=tx_status if matched else "skipped",
        license_granted=license_granted,
        match_score=round(match_score, 4),
        timestamp=datetime.utcnow(),
        memo=f"Agent: {agent_name} | Identity: #{identity_id}",
    )
    session.add(tx_record)
    session.commit()
    session.refresh(tx_record)

    # 6. Issue License token if granted
    license_data = None
    if license_granted:
        token = str(uuid.uuid4())
        expires_at = datetime.utcnow() + timedelta(hours=license_ttl_hours)
        lic = License(
            token=token,
            identity_id=identity_id,
            agent_name=agent_name,
            owner_id=identity.owner_id,
            tx_id=tx_record.tx_id,
            amount_hbar=identity.price_hbar,
            expires_at=expires_at,
        )
        session.add(lic)

        # Update identity usage_count
        identity.usage_count = (identity.usage_count or 0) + 1
        session.add(identity)

        license_data = {
            "token": token,
            "expires_at": expires_at.isoformat(),
            "ttl_hours": license_ttl_hours,
            "identity_id": identity_id,
            "identity_name": identity.owner_name,
            "identity_type": identity.identity_type,
        }

    # 7. Update AgentProfile stats
    agent.total_requests += 1
    agent.last_seen = datetime.utcnow()
    if license_granted:
        agent.approved_requests += 1
        agent.total_hbar_spent += identity.price_hbar
    else:
        agent.rejected_requests += 1
    session.add(agent)
    session.commit()

    return {
        "license_granted": license_granted,
        "match_score": round(match_score, 4),
        "matched": matched,
        "threshold_used": threshold,
        "agent": agent_name,
        "agent_type": _infer_agent_type(agent_name),
        "agent_account": get_agent_account(agent_name),
        "transaction": {
            "id": tx_record.id,
            "tx_id": tx_record.tx_id,
            "status": tx_record.status,
            "amount_hbar": tx_record.amount_hbar,
            "from_account": tx_result.from_account if tx_result else None,
            "to_account": tx_result.to_account if tx_result else None,
            "consensus_timestamp": tx_result.consensus_timestamp if tx_result else None,
            "timestamp": tx_record.timestamp.isoformat(),
            "hashscan_url": hashscan_url(tx_record.tx_id) if tx_result else None,
        } if matched else None,
        "license": license_data,
        "reason": (
            "License granted — payment processed on Hedera TESTNET"
            if license_granted
            else ("Payment failed on TESTNET" if matched else
                  f"Match score {match_score:.1%} below threshold {threshold:.0%}")
        ),
    }
