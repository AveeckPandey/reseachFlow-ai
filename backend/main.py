from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes.research import router as research_router
from routes.websocket import router as ws_router

app = FastAPI(title="ResearchFlow AI API")

# Enable CORS for frontend requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(research_router)
app.include_router(ws_router)