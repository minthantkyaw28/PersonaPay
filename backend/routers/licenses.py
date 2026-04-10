"""
Licenses Router — Phase 4
GET  /licenses/                  — list all licenses
GET  /licenses/{token}           — get license detail
POST /licenses/verify            — verify a token is valid
POST /licenses/{token}/revoke    — revoke a license
GET  /licenses/analytics/revenue — revenue analytics data
"""
from datetime import datetime, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlmodel import Session, select, func

from database import License, Identity, Transaction, get_session

router = APIRouter(prefix="/licenses", tags=["licenses"])


def _serialize(lic: License, identity: Optional[Identity] = None) -> dict:
    now = datetime.utcnow()
    is_expired = now > lic.expires_at
    is_valid = lic.is_revoked is False and not is_expired
    seconds_left = max(0, int((lic.expires_at - now).total_seconds()))

    return {
        "id": lic.id,
        "token": lic.token,
        "identity_id": lic.identity_id,
        "identity_name": identity.owner_name if identity else None,
        "identity_type": identity.identity_type if identity else None,
        "agent_name": lic.agent_name,
        "owner_id": lic.owner_id,
        "tx_id": lic.tx_id,
        "amount_hbar": lic.amount_hbar,
        "issued_at": lic.issued_at.isoformat(),
        "expires_at": lic.expires_at.isoformat(),
        "is_expired": is_expired,
        "is_revoked": lic.is_revoked,
        "is_valid": is_valid,
        "use_count": lic.use_count,
        "max_uses": lic.max_uses,
        "seconds_remaining": seconds_left,
        "hours_remaining": round(seconds_left / 3600, 1),
    }


@router.get("/")
async def list_licenses(
    owner_id: Optional[str] = None,
    identity_id: Optional[int] = None,
    valid_only: bool = False,
    session: Session = Depends(get_session),
):
    q = select(License)
    if owner_id:
        q = q.where(License.owner_id == owner_id)
    if identity_id:
        q = q.where(License.identity_id == identity_id)
    licenses = session.exec(q.order_by(License.issued_at.desc()).limit(100)).all()

    result = []
    for lic in licenses:
        identity = session.get(Identity, lic.identity_id)
        serialized = _serialize(lic, identity)
        if valid_only and not serialized["is_valid"]:
            continue
        result.append(serialized)
    return result


@router.get("/analytics/revenue")
async def revenue_analytics(session: Session = Depends(get_session)):
    """Phase 4: Revenue analytics — daily HBAR, top identities, top agents."""
    now = datetime.utcnow()

    # All time totals
    all_txs = session.exec(
        select(Transaction).where(Transaction.license_granted == True)
    ).all()

    total_hbar = sum(t.amount_hbar for t in all_txs)
    total_licenses = len(all_txs)

    # Daily breakdown (last 7 days)
    daily = {}
    for i in range(7):
        day = (now - timedelta(days=i)).strftime("%Y-%m-%d")
        daily[day] = {"date": day, "hbar": 0.0, "licenses": 0}
    for tx in all_txs:
        day = tx.timestamp.strftime("%Y-%m-%d")
        if day in daily:
            daily[day]["hbar"] += tx.amount_hbar
            daily[day]["licenses"] += 1
    daily_list = sorted(daily.values(), key=lambda x: x["date"])

    # Top identities by revenue
    identity_revenue: dict = {}
    for tx in all_txs:
        eid = tx.identity_id
        identity_revenue.setdefault(eid, {"identity_id": eid, "hbar": 0.0, "licenses": 0})
        identity_revenue[eid]["hbar"] += tx.amount_hbar
        identity_revenue[eid]["licenses"] += 1
    for eid, data in identity_revenue.items():
        ident = session.get(Identity, eid)
        data["name"] = ident.owner_name if ident else f"#{eid}"
        data["type"] = ident.identity_type if ident else "unknown"
    top_identities = sorted(identity_revenue.values(), key=lambda x: x["hbar"], reverse=True)[:5]

    # Top agents by spend
    agent_spend: dict = {}
    for tx in all_txs:
        agent_spend.setdefault(tx.payer_agent, {"agent": tx.payer_agent, "hbar": 0.0, "licenses": 0})
        agent_spend[tx.payer_agent]["hbar"] += tx.amount_hbar
        agent_spend[tx.payer_agent]["licenses"] += 1
    top_agents = sorted(agent_spend.values(), key=lambda x: x["hbar"], reverse=True)[:5]

    # Active licenses right now
    all_licenses = session.exec(select(License)).all()
    active_now = sum(
        1 for lic in all_licenses
        if not lic.is_revoked and datetime.utcnow() <= lic.expires_at
    )

    return {
        "total_hbar_earned": round(total_hbar, 4),
        "total_licenses_issued": total_licenses,
        "active_licenses_now": active_now,
        "daily_breakdown": daily_list,
        "top_identities": top_identities,
        "top_agents": top_agents,
    }


@router.get("/{token}")
async def get_license(token: str, session: Session = Depends(get_session)):
    lic = session.exec(select(License).where(License.token == token)).first()
    if not lic:
        raise HTTPException(status_code=404, detail="License not found")
    identity = session.get(Identity, lic.identity_id)
    return _serialize(lic, identity)


class VerifyBody(BaseModel):
    token: str
    agent_name: Optional[str] = None  # optional extra check


@router.post("/verify")
async def verify_license(body: VerifyBody, session: Session = Depends(get_session)):
    """
    Phase 4: Verify a license token.
    AI agents call this before using an identity to confirm their license is still valid.
    """
    lic = session.exec(select(License).where(License.token == body.token)).first()
    if not lic:
        return {"valid": False, "reason": "Token not found"}

    now = datetime.utcnow()
    if lic.is_revoked:
        return {"valid": False, "reason": "License has been revoked"}
    if now > lic.expires_at:
        return {"valid": False, "reason": "License has expired"}
    if body.agent_name and lic.agent_name != body.agent_name:
        return {"valid": False, "reason": "Token issued to a different agent"}
    if lic.max_uses and lic.use_count >= lic.max_uses:
        return {"valid": False, "reason": "Maximum use count reached"}

    # Increment use count
    lic.use_count += 1
    session.add(lic)
    session.commit()

    identity = session.get(Identity, lic.identity_id)
    return {
        "valid": True,
        "token": lic.token,
        "identity_id": lic.identity_id,
        "identity_name": identity.owner_name if identity else None,
        "identity_type": identity.identity_type if identity else None,
        "agent_name": lic.agent_name,
        "expires_at": lic.expires_at.isoformat(),
        "seconds_remaining": max(0, int((lic.expires_at - now).total_seconds())),
        "use_count": lic.use_count,
        "reason": "License is valid",
    }


@router.post("/{token}/revoke")
async def revoke_license(token: str, session: Session = Depends(get_session)):
    lic = session.exec(select(License).where(License.token == token)).first()
    if not lic:
        raise HTTPException(status_code=404, detail="License not found")
    lic.is_revoked = True
    session.add(lic)
    session.commit()
    return {"message": "License revoked", "token": token}
