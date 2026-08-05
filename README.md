# ResearchFlow AI

ResearchFlow AI is a full-stack, multi-agent research assistant. Give it a topic, academic question, or company name and it produces a sourced research report through a structured pipeline of planning, web search, content extraction, fact-checking, writing, and review.

The application also keeps a history of completed reports, indexes source material in a vector database, supports follow-up questions over the collected sources, and exports reports as PDFs.

## What it does

1. **Plans the investigation** – turns a broad prompt into a focused search strategy.
2. **Searches the web** – uses SerpAPI to find relevant sources.
3. **Reads and indexes sources** – extracts page content, summarizes it, and stores chunk embeddings in ChromaDB.
4. **Checks claims** – passes the collected evidence through a fact-checking agent.
5. **Writes and critiques a report** – drafts the final markdown report and performs a final quality review.
6. **Supports report Q&A** – retrieves relevant source chunks to answer follow-up questions about a saved report.

## Architecture

```text
Next.js frontend (port 3000)
        |
        | REST + WebSocket
        v
FastAPI backend (port 8000)
        |
        +-- LangGraph multi-agent workflow
        |     Planner -> Search -> Research -> Fact Checker -> Writer -> Critic
        |
        +-- MySQL: report metadata and generated reports
        +-- ChromaDB: source-document vector collections
        +-- Gemini or Ollama: language-model inference
        +-- SerpAPI + web scraper: research discovery and source extraction
```

## Project structure

```text
researchFlow-ai/
├── frontend/                    # Next.js 16 / React research dashboard
│   ├── app/                     # Overview, research-run, and report pages
│   ├── components/              # Form, report viewer, timeline, layout components
│   ├── services/api.ts          # Axios client and Firebase token helper
│   ├── lib/firebase.ts          # Firebase client initialization
│   └── types/                   # Frontend TypeScript types
├── backend/                     # FastAPI research service
│   ├── agents/                  # Six LangGraph workflow agents
│   ├── graph/                   # Shared workflow state and graph definition
│   ├── routes/                  # REST, WebSocket, report-chat, and PDF endpoints
│   ├── services/                # LLM, SerpAPI, scraper, PDF services
│   ├── prompts/                 # Agent prompt templates
│   ├── database/                # SQLAlchemy models and database session
│   ├── chroma_db/               # Local vector-store data (generated; untracked)
│   └── main.py                  # FastAPI entry point
├── docker-compose.yml           # MySQL, backend, and frontend services
└── aws_deployment.md            # AWS deployment notes
```

## Local setup

### 1. Configure environment files

Copy the templates and fill in your own credentials. Do not commit the resulting `.env.local` files.

```powershell
Copy-Item backend\.env.example backend\.env.local
Copy-Item frontend\.env.example frontend\.env.local
```

The backend needs a Gemini API key (or a running Ollama instance) and a SerpAPI key. The frontend needs the Firebase web-app configuration only when Firebase authentication is enabled.

### 2. Start with Docker

```powershell
docker compose up --build
```

Open `http://localhost:3000`. Docker exposes MySQL on host port `3307`, the backend on `8000`, and the frontend on `3000`.

### 3. Or run services separately

```powershell
# Terminal 1 – database must be running and match DATABASE_URL
cd backend
uv sync
uv run python create_tables.py
uv run uvicorn main:app --reload --port 8000

# Terminal 2
cd frontend
npm install
npm run dev
```

## API surface

| Endpoint | Purpose |
| --- | --- |
| `POST /research` | Runs the full workflow synchronously. |
| `GET /reports` | Lists saved research reports. |
| `GET /reports/{id}` | Returns a single report and critique. |
| `GET /reports/{id}/export` | Downloads a report as a PDF. |
| `POST /reports/{id}/chat` | Answers a question using that report's indexed sources. |
| `WS /ws/research` | Streams progress, logs, citations, and the final report for a live run. |

## Technology stack

- **Frontend:** Next.js 16, React 19, TypeScript, Axios, Firebase Auth, Tailwind CSS
- **Backend:** FastAPI, SQLAlchemy, LangGraph, LangChain
- **AI & research:** Google Gemini or Ollama, SerpAPI, Trafilatura, Beautiful Soup
- **Data:** MySQL and ChromaDB
- **Operations:** Docker Compose and UV

## Security notes

- Keep all API keys, Firebase settings, and database credentials in ignored environment files.
- Rotate any key that was previously placed in a source-controlled configuration file.
- For production, restrict CORS, use a strong database password, and store secrets in a managed secret service.
