import os
import requests
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session
import chromadb

from database.models import ResearchReport, User
from database.session import SessionLocal
from services.pdf_service import generate_report_pdf
from services.llm_service import llm_service
from graph.workflow import graph
from utils.logger import extract_text

router = APIRouter(tags=["research"])

# ChromaDB Setup for RAG Chat
CHROMA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "chroma_db")
chroma_client = chromadb.PersistentClient(path=CHROMA_DIR)


class ResearchRequest(BaseModel):
    query: str


class ChatRequest(BaseModel):
    message: str


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_gemini_embedding(text: str) -> list[float]:
    api_key = os.getenv("GOOGLE_API_KEY")
    if not api_key:
        raise ValueError("GOOGLE_API_KEY not found in environment.")

    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-2:embedContent?key={api_key}"
    payload = {
        "model": "models/gemini-embedding-2",
        "content": {
            "parts": [{"text": text}]
        }
    }
    res = requests.post(url, json=payload, timeout=15)
    res.raise_for_status()
    return res.json()["embedding"]["values"]


@router.post("/research")
def research(
    payload: ResearchRequest,
    db: Session = Depends(get_db),
):
    # Create database record beforehand (no authentication)
    report_rec = ResearchReport(
        user_id=None,
        query=payload.query,
        report="",
        critique=""
    )
    db.add(report_rec)
    db.commit()
    db.refresh(report_rec)

    # Invoke graph synchronously
    result = graph.invoke(
        {
            "query": payload.query,
            "plan": "",
            "search_queries": [],
            "search_results": [],
            "raw_documents": [],
            "summaries": [],
            "verified_facts": [],
            "citations": [],
            "report": "",
            "critique": "",
            "logs": [],
            "current_agent": "API",
            "progress": 0,
            "report_id": report_rec.id
        }
    )

    # Save outputs to DB
    report_rec.report = result.get("report", "")
    report_rec.critique = result.get("critique", "")
    db.commit()

    result["report_id"] = report_rec.id
    return result


@router.get("/reports")
def get_reports(
    db: Session = Depends(get_db),
):
    reports = (
        db.query(ResearchReport)
        .order_by(ResearchReport.created_at.desc())
        .all()
    )
    return reports


@router.get("/reports/{report_id}")
def get_report(
    report_id: int,
    db: Session = Depends(get_db),
):
    report = (
        db.query(ResearchReport)
        .filter(ResearchReport.id == report_id)
        .first()
    )

    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Report not found"
        )
    return report


@router.get("/reports/{report_id}/export")
def export_report(
    report_id: int,
    db: Session = Depends(get_db),
):
    report = (
        db.query(ResearchReport)
        .filter(ResearchReport.id == report_id)
        .first()
    )

    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Report not found"
        )

    pdf_buffer = generate_report_pdf(report)
    filename = f"report_{report_id}.pdf"
    
    return StreamingResponse(
        pdf_buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


@router.post("/reports/{report_id}/chat")
def chat_with_report(
    report_id: int,
    payload: ChatRequest,
    db: Session = Depends(get_db),
):
    # Verify report exists
    report = (
        db.query(ResearchReport)
        .filter(ResearchReport.id == report_id)
        .first()
    )
    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Report not found"
        )

    # Search ChromaDB
    context = ""
    sources = []
    try:
        collection_name = f"report_{report_id}"
        collection = chroma_client.get_collection(name=collection_name)
        
        # Get query embedding
        query_vector = get_gemini_embedding(payload.message)
        
        # Search
        results = collection.query(
            query_embeddings=[query_vector],
            n_results=4
        )
        
        if results and "documents" in results and results["documents"]:
            docs = results["documents"][0]
            metas = results["metadatas"][0] if "metadatas" in results else []
            for idx, (doc, meta) in enumerate(zip(docs, metas)):
                context += f"[Document {idx+1}]\n{doc}\n\n"
                if meta:
                    sources.append({
                        "url": meta.get("source", ""),
                        "title": meta.get("title", "Source")
                    })
    except Exception as e:
        # Vector collection might not exist yet if vector indexing failed or was skipped
        context = "No detailed source context is available for this report."
        
    # Query LLM with Context
    llm = llm_service.get_llm("default")
    
    prompt = (
        "You are an AI research assistant. You are answering user questions based on the source documents "
        "collected during our research. Answer the question using the provided context as much as possible.\n\n"
        f"Context from sources:\n{context}\n"
        f"User Question: {payload.message}\n\n"
        "Please provide a comprehensive answer, citing [Document 1], [Document 2] etc., where relevant. "
        "If you don't know, or if the context doesn't provide enough information, write the best logical response based on the context."
    )
    
    response = llm.invoke(prompt)
    
    # Deduplicate sources
    seen_urls = set()
    unique_sources = []
    for s in sources:
        if s["url"] not in seen_urls:
            seen_urls.add(s["url"])
            unique_sources.append(s)
            
    return {
        "answer": extract_text(response.content),
        "sources": unique_sources
    }
