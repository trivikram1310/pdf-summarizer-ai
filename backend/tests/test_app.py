import pymupdf
from fastapi.testclient import TestClient
from app.ai.providers.gemini import provider
from app.commands.router import route
from app.main import app


def test_router():
    assert route("Create a new chat.")["action"] == "new"
    assert route("Rename this chat to Physics")["arg"] == "Physics"
    assert route("How do I delete a file?")["action"] == "ask"


def test_isolation_and_pdf(monkeypatch):
    seen = []
    monkeypatch.setattr(provider, "embed", lambda t: [[1.0, 0.0] for _ in t])
    monkeypatch.setattr(provider, "generate", lambda s, turns: seen.append(turns) or "ok")
    c = TestClient(app)
    token = c.post("/api/register", json={"name": "alice", "password": "password123"}).json()["token"]
    other = c.post("/api/register", json={"name": "bob", "password": "password123"}).json()["token"]
    c.headers["Authorization"] = f"Bearer {token}"
    a, b = (c.post("/api/conversations").json()["id"] for _ in range(2))
    doc = pymupdf.open()
    doc.new_page().insert_text((72, 72), "SECRET-A")
    assert c.post(f"/api/conversations/{a}/pdf", files={"file": ("a.pdf", doc.tobytes())}).status_code == 200
    c.post(f"/api/conversations/{a}/chat", json={"text": "what is it"})
    c.post(f"/api/conversations/{b}/chat", json={"text": "what is it"})
    assert "SECRET-A" in str(seen[0]) and "SECRET-A" not in str(seen[1])
    for i in (a, b):
        assert c.delete(f"/api/conversations/{i}").status_code == 200
    mine = c.post("/api/conversations").json()["id"]
    c.headers["Authorization"] = f"Bearer {other}"
    assert c.get("/api/conversations").json() == []
    assert c.get(f"/api/conversations/{mine}/messages").status_code == 404
    assert c.delete(f"/api/conversations/{mine}").status_code == 404
    c.headers.pop("Authorization")
    assert c.get("/api/conversations").status_code == 401
