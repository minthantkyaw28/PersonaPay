"""
Seed script — PersonaPay Phase 2
Seeds 3 demo identities with realistic data + triggers one agent request each.
Run: python seed.py
"""
import asyncio
import sys
sys.path.insert(0, ".")

from sqlmodel import Session
from database import create_db, engine, Identity
from services.embedding_service import generate_embedding, generate_identity_hash, embedding_to_json
from services.hedera_service import anchor_identity_on_chain
from services.licensing_service import process_agent_request

DEMO_IDENTITIES = [
    {
        "owner_name": "Alex Rivera",
        "owner_id": "0.0.5930124",
        "identity_type": "voice",
        "price_hbar": 2.0,
        "seed": "alex-rivera-voice-demo-2024",
    },
    {
        "owner_name": "Maya Chen",
        "owner_id": "0.0.5930125",
        "identity_type": "face",
        "price_hbar": 3.5,
        "seed": "maya-chen-face-demo-2024",
    },
    {
        "owner_name": "Jordan Kim",
        "owner_id": "0.0.5930126",
        "identity_type": "text",
        "price_hbar": 1.0,
        "seed": "jordan-kim-text-demo-2024",
    },
]

DEMO_AGENTS = ["Aria-v2 (ElevenLabs)", "SynthVoice-GPT", "MetaVoice-3"]


async def seed():
    create_db()
    print("🌱 Seeding PersonaPay demo data...\n")

    with Session(engine) as session:
        # Check if already seeded
        from sqlmodel import select
        existing = session.exec(select(Identity)).first()
        if existing:
            print("⚠️  DB already has data — skipping seed. Delete personapay.db to reseed.")
            return

    ids = []
    for demo in DEMO_IDENTITIES:
        raw = demo["seed"].encode()
        hash_ = generate_identity_hash(raw)
        emb = generate_embedding(raw)
        anchor = await anchor_identity_on_chain(demo["owner_id"], hash_, demo["identity_type"])

        identity = Identity(
            owner_name=demo["owner_name"],
            owner_id=demo["owner_id"],
            identity_type=demo["identity_type"],
            identity_hash=hash_,
            embedding=embedding_to_json(emb),
            price_hbar=demo["price_hbar"],
            anchor_tx_id=anchor.tx_id,
            anchor_timestamp=anchor.timestamp,
        )
        with Session(engine) as session:
            session.add(identity)
            session.commit()
            session.refresh(identity)
            ids.append(identity.id)
            print(f"✅ Registered: {demo['owner_name']} (#{identity.id}) | anchor: {anchor.tx_id[:40]}...")

    print()
    # Simulate one agent request per identity
    for i, identity_id in enumerate(ids):
        agent = DEMO_AGENTS[i % len(DEMO_AGENTS)]
        with Session(engine) as session:
            result = await process_agent_request(session, agent, identity_id)
            status = "✅ License granted" if result["license_granted"] else "❌ Rejected"
            print(f"{status}: {agent} → Identity #{identity_id} | score={result['match_score']:.2%}")

    print("\n🎉 Seed complete! Visit http://localhost:3000/dashboard")


if __name__ == "__main__":
    asyncio.run(seed())
