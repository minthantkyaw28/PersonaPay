"""
PersonaPay — FastAPI Backend
Agentic Identity Licensing Protocol
"""
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import create_db
from routers import identities, transactions
from routers.agents import router as agent_router, agents_router
from routers.licenses import router as licenses_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    create_db()
    yield
    # Shutdown (nothing to clean up)


app = FastAPI(
    title="PersonaPay API",
    description="Agentic Identity Licensing Protocol — TESTNET",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — allow Next.js dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(identities.router)
app.include_router(agent_router)
app.include_router(agents_router)
app.include_router(transactions.router)
app.include_router(licenses_router)


@app.get("/health")
async def health():
    from services.hedera_service import is_real_mode
    mode = "REAL TESTNET" if is_real_mode() else "SIMULATED TESTNET"
    return {
        "status": "ok",
        "service": "PersonaPay API",
        "network": "Hedera TESTNET",
        "hedera_mode": mode,
    }


@app.get("/")
async def root():
    return {
        "service": "PersonaPay",
        "tagline": "Identity becomes programmable in the agentic economy",
        "docs": "/docs",
    }
