
import re
import numpy as np


WHOLE = re.compile(
    r"summar|summary|conclusion|entire document|whole document|"
    r"all chapters|key concepts|exam questions",
    re.I,
)

RELEVANCE_THRESHOLD = 0.45


def select(question, rows, embed, k=6):
    """Return relevant PDF chunks from the current conversation."""

    if not rows:
        return []

    # For whole-document requests, sample across the document.
    if WHOLE.search(question):
        step = max(1, len(rows) // 40)
        return rows[::step][:40]

    vectors = np.array(
        [row.vector for row in rows],
        dtype=float
    )

    query_vector = np.array(
        embed([question])[0],
        dtype=float
    )

    scores = vectors @ query_vector / (
        np.linalg.norm(vectors, axis=1)
        * np.linalg.norm(query_vector)
        + 1e-9
    )

    ranked = np.argsort(scores)[::-1]

    relevant = [
        rows[i]
        for i in ranked[:k]
        if scores[i] >= RELEVANCE_THRESHOLD
    ]

    return relevant
