from datetime import datetime
from typing import Optional
from sqlmodel import Field, SQLModel, create_engine, Session, select

DATABASE_URL = "sqlite:///./personapay.db"
engine = create_engine(DATABASE_URL, echo=False)


class Identity(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    owner_name: str
    owner_id: str
    identity_type: str
    identity_hash: str
    embedding: str
    price_hbar: float = 1.0
    created_at: datetime = Field(default_factory=datetime.utcnow)
    is_active: bool = True
    anchor_tx_id: Optional[str] = Field(default=None)
    anchor_timestamp: Optional[datetime] = Field(default=None)
    usage_count: int = Field(default=0)
    file_name: Optional[str] = Field(default=None)
    match_threshold: float = Field(default=0.85)


class Transaction(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    tx_id: str
    payer_agent: str
    owner_id: str
    identity_id: int
    amount_hbar: float
    status: str
    license_granted: bool
    match_score: float
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    memo: str = ""


class AgentProfile(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    agent_name: str = Field(index=True, unique=True)
    hedera_account: str
    agent_type: str = Field(default="voice-clone")
    total_requests: int = Field(default=0)
    approved_requests: int = Field(default=0)
    rejected_requests: int = Field(default=0)
    total_hbar_spent: float = Field(default=0.0)
    first_seen: datetime = Field(default_factory=datetime.utcnow)
    last_seen: datetime = Field(default_factory=datetime.utcnow)
    is_blocked: bool = Field(default=False)


# ── Phase 4: License tokens ────────────────────────────────
class License(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    token: str = Field(index=True, unique=True)       # UUID license token
    identity_id: int
    agent_name: str
    owner_id: str
    tx_id: str                                         # Hedera TX that paid for this license
    amount_hbar: float
    issued_at: datetime = Field(default_factory=datetime.utcnow)
    expires_at: datetime                               # configurable TTL
    is_revoked: bool = Field(default=False)
    use_count: int = Field(default=0)                  # how many times verified
    max_uses: Optional[int] = Field(default=None)      # None = unlimited


def create_db():
    SQLModel.metadata.create_all(engine)


def get_session():
    with Session(engine) as session:
        yield session
