from fastapi import APIRouter, Depends
from sqlmodel import Session, select

from database import Transaction, get_session

router = APIRouter(prefix="/transactions", tags=["transactions"])


@router.get("/")
async def list_transactions(session: Session = Depends(get_session)):
    """Return all licensing transactions ordered by most recent."""
    txs = session.exec(
        select(Transaction).order_by(Transaction.timestamp.desc())
    ).all()
    return [
        {
            "id": t.id,
            "tx_id": t.tx_id,
            "payer_agent": t.payer_agent,
            "owner_id": t.owner_id,
            "identity_id": t.identity_id,
            "amount_hbar": t.amount_hbar,
            "status": t.status,
            "license_granted": t.license_granted,
            "match_score": t.match_score,
            "timestamp": t.timestamp.isoformat(),
            "memo": t.memo,
        }
        for t in txs
    ]
