import json
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlmodel import Session, select

from database import Identity, Transaction, get_session
from services.embedding_service import (
    generate_embedding,
    generate_identity_hash,
    embedding_to_json,
)
from services.hedera_service import (
    anchor_identity_on_chain,
    hashscan_url,
    get_creator_account,
)

router = APIRouter(prefix="/identities", tags=["identities"])


def _serialize(i: Identity, full: bool = False) -> dict:
    base = {
        "id": i.id,
        "owner_name": i.owner_name,
        "owner_id": i.owner_id,
        "identity_type": i.identity_type,
        "identity_hash": i.identity_hash if full else (i.identity_hash[:16] + "..."),
        "identity_hash_full": i.identity_hash,
        "price_hbar": i.price_hbar,
        "match_threshold": i.match_threshold,
        "created_at": i.created_at.isoformat(),
        "is_active": i.is_active,
        "usage_count": i.usage_count,
        "file_name": i.file_name,
        "anchor_tx_id": i.anchor_tx_id,
        "anchor_timestamp": i.anchor_timestamp.isoformat() if i.anchor_timestamp else None,
        "anchor_hashscan_url": hashscan_url(i.anchor_tx_id) if i.anchor_tx_id else None,
        "hedera_account": get_creator_account(i.owner_id),
    }
    return base


@router.post("/register")
async def register_identity(
    owner_name: str = Form(...),
    owner_id: str = Form(...),
    identity_type: str = Form("voice"),
    price_hbar: float = Form(1.0),
    file: Optional[UploadFile] = File(None),
    session: Session = Depends(get_session),
):
    """
    Register a new identity (voice/face/text).
    Phase 2: also anchors the identity hash on Hedera TESTNET.
    """
    file_name = None
    if file:
        raw_data = await file.read()
        file_name = file.filename
    else:
        raw_data = f"{owner_name}:{owner_id}:{identity_type}:{datetime.utcnow().isoformat()}".encode()

    identity_hash = generate_identity_hash(raw_data)
    embedding = generate_embedding(raw_data)

    # ── Phase 2: Anchor on Hedera TESTNET ─────────────────────
    anchor_result = await anchor_identity_on_chain(
        owner_id=owner_id,
        identity_hash=identity_hash,
        identity_type=identity_type,
    )
    # ──────────────────────────────────────────────────────────

    identity = Identity(
        owner_name=owner_name,
        owner_id=owner_id,
        identity_type=identity_type,
        identity_hash=identity_hash,
        embedding=embedding_to_json(embedding),
        price_hbar=price_hbar,
        file_name=file_name,
        anchor_tx_id=anchor_result.tx_id,
        anchor_timestamp=anchor_result.timestamp,
    )
    session.add(identity)
    session.commit()
    session.refresh(identity)

    return {
        **_serialize(identity, full=True),
        "message": "Identity registered and anchored on Hedera TESTNET",
        "anchor": {
            "tx_id": anchor_result.tx_id,
            "status": anchor_result.status,
            "memo": anchor_result.memo,
            "consensus_timestamp": anchor_result.consensus_timestamp,
            "hashscan_url": hashscan_url(anchor_result.tx_id),
        },
    }


@router.get("/")
async def list_identities(session: Session = Depends(get_session)):
    identities = session.exec(
        select(Identity).where(Identity.is_active == True)
    ).all()
    return [_serialize(i) for i in identities]


@router.get("/{identity_id}")
async def get_identity(identity_id: int, session: Session = Depends(get_session)):
    identity = session.get(Identity, identity_id)
    if not identity:
        raise HTTPException(status_code=404, detail="Identity not found")

    # fetch usage transactions
    txs = session.exec(
        select(Transaction)
        .where(Transaction.identity_id == identity_id)
        .order_by(Transaction.timestamp.desc())
        .limit(20)
    ).all()

    data = _serialize(identity, full=True)
    data["usage_history"] = [
        {
            "id": t.id,
            "tx_id": t.tx_id,
            "payer_agent": t.payer_agent,
            "amount_hbar": t.amount_hbar,
            "license_granted": t.license_granted,
            "match_score": t.match_score,
            "timestamp": t.timestamp.isoformat(),
        }
        for t in txs
    ]
    return data


@router.patch("/{identity_id}/price")
async def update_price(
    identity_id: int,
    price_hbar: float,
    session: Session = Depends(get_session),
):
    identity = session.get(Identity, identity_id)
    if not identity:
        raise HTTPException(status_code=404, detail="Identity not found")
    identity.price_hbar = price_hbar
    session.add(identity)
    session.commit()
    return {"message": "Price updated", "price_hbar": price_hbar}


@router.delete("/{identity_id}")
async def deactivate_identity(
    identity_id: int,
    session: Session = Depends(get_session),
):
    identity = session.get(Identity, identity_id)
    if not identity:
        raise HTTPException(status_code=404, detail="Identity not found")
    identity.is_active = False
    session.add(identity)
    session.commit()
    return {"message": "Identity deactivated"}


@router.patch("/{identity_id}/threshold")
async def update_threshold(
    identity_id: int,
    match_threshold: float,
    session: Session = Depends(get_session),
):
    """Phase 3: Update the match threshold for an identity (0.0 - 1.0)."""
    if not 0.0 < match_threshold <= 1.0:
        raise HTTPException(status_code=422, detail="Threshold must be between 0.01 and 1.0")
    identity = session.get(Identity, identity_id)
    if not identity:
        raise HTTPException(status_code=404, detail="Identity not found")
    identity.match_threshold = match_threshold
    session.add(identity)
    session.commit()
    return {"message": "Threshold updated", "match_threshold": match_threshold}
