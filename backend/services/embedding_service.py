"""
Embedding Service — PersonaPay
Generates deterministic mock embeddings from identity data.
In production, replace with a real voice/face embedding model.
"""
import hashlib
import json
import math
import random
from typing import List


EMBEDDING_DIM = 64


def _hash_to_seed(data: bytes) -> int:
    """Convert arbitrary bytes to a deterministic seed."""
    digest = hashlib.sha256(data).hexdigest()
    return int(digest[:16], 16)


def generate_embedding(data: bytes) -> List[float]:
    """
    Generate a mock L2-normalized embedding vector from raw bytes.
    Deterministic: same input → same embedding.
    """
    seed = _hash_to_seed(data)
    rng = random.Random(seed)

    vec = [rng.gauss(0, 1) for _ in range(EMBEDDING_DIM)]

    # L2 normalize
    magnitude = math.sqrt(sum(x * x for x in vec))
    if magnitude > 0:
        vec = [x / magnitude for x in vec]

    return vec


def generate_identity_hash(data: bytes) -> str:
    """SHA-256 hash of the raw identity data."""
    return hashlib.sha256(data).hexdigest()


def cosine_similarity(a: List[float], b: List[float]) -> float:
    """Cosine similarity between two vectors (already normalized → dot product)."""
    if len(a) != len(b):
        return 0.0
    return sum(x * y for x, y in zip(a, b))


def embedding_from_json(json_str: str) -> List[float]:
    return json.loads(json_str)


def embedding_to_json(vec: List[float]) -> str:
    return json.dumps(vec)
