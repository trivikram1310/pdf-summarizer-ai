# VoxMind AI

## Architecture
React UI -> REST/WebSocket -> FastAPI -> command router -> AI engine / conversations / PDF retrieval -> Gemini, SQLite, FAISS.
Speech runs in the browser first. Browser speech recognition may send audio to the browser vendor's servers.

## Modules (backend/app)
api: routes | ai: providers, conversation, prompts | voice: speech fallbacks | commands: intent routing
pdf: extraction, chunking | retrieval: embeddings, FAISS | workspace: per-chat files | database: SQLAlchemy
services: shared logic | core: config, errors, logging

## Stack and dependencies
Installed: see backend/requirements.txt and frontend/package.json.
Structure change from your tree: added pytest.ini so tests can import `app`.

## Windows setup (PowerShell)
Install first (then reopen PowerShell):

    winget install Python.Python.3.12
    winget install OpenJS.NodeJS.LTS

Terminal 1, from the VoxMind-AI folder:

    Copy-Item .env.example .env
    cd backend
    py -3.12 -m venv .venv
    .\.venv\Scripts\python.exe -m pip install -r requirements.txt
    .\.venv\Scripts\python.exe -m pytest
    .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload

Terminal 2:

    cd frontend
    npm.cmd install
    npm.cmd run dev

## Connectivity test
Open http://localhost:5173. The status should say "Backend connected".
Stop the backend and reload: it should say "Offline".

## Use
Put your key from Google AI Studio in `.env` (`GEMINI_API_KEY=`), restart the backend, open the app in Chrome, press Start listening.
Say: "new chat", "rename this chat to Physics", "open Physics", "delete this chat" (then "yes"), "summarize the document", "stop".
PDF text, questions and history excerpts are sent to Gemini. Chrome speech recognition may send audio to Google.

## Not included
Streaming/WebSockets, cloud speech fallback and TTS, OCR, FAISS (NumPy search is used), particle cloud.
