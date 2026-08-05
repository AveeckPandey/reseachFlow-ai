import asyncio
import os
from typing import Optional
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query
from database.session import SessionLocal
from database.models import User, ResearchReport
from graph.workflow import graph

router = APIRouter(tags=["websocket"])





@router.websocket("/ws/research")
async def websocket_research(websocket: WebSocket, token: str = Query(None)):
    await websocket.accept()

    try:
        # Wait for the client to send the research request
        data = await websocket.receive_json()
        query = data.get("query")
        if not query:
            await websocket.send_json({"error": "Missing query"})
            await websocket.close(code=1003)
            return

        # Create draft report in MySQL Database so that agents have a report_id
        db = SessionLocal()
        report = ResearchReport(
            user_id=None,
            query=query,
            report="",
            critique=""
        )
        db.add(report)
        db.commit()
        db.refresh(report)
        report_id = report.id
        db.close()

        # Send initial status
        await websocket.send_json({
            "type": "status",
            "progress": 5,
            "current_agent": "System",
            "logs": ["Starting research run...", f"Allocated report record #{report_id}."],
            "report_id": report_id
        })

        # Initial state for the graph
        initial_state = {
            "query": query,
            "plan": "",
            "search_queries": [],
            "search_results": [],
            "raw_documents": [],
            "summaries": [],
            "verified_facts": [],
            "citations": [],
            "report": "",
            "critique": "",
            "logs": ["Initialized research graph."],
            "current_agent": "API",
            "progress": 5,
            "report_id": report_id
        }

        final_state = None

        # Execute the LangGraph workflow asynchronously and stream states
        async for event in graph.astream(initial_state, stream_mode="values"):
            final_state = event
            await websocket.send_json({
                "type": "update",
                "progress": event.get("progress", 0),
                "current_agent": event.get("current_agent", "Idle"),
                "logs": event.get("logs", []),
                "report": event.get("report", ""),
                "citations": event.get("citations", []),
                "critique": event.get("critique", ""),
                "report_id": report_id
            })
            await asyncio.sleep(0.1)

        # Update database with the final results
        if final_state:
            db = SessionLocal()
            db_report = db.query(ResearchReport).filter(ResearchReport.id == report_id).first()
            if db_report:
                db_report.report = final_state.get("report", "")
                db_report.critique = final_state.get("critique", "")
                db.commit()
            db.close()

            # Send completion packet
            await websocket.send_json({
                "type": "complete",
                "progress": 100,
                "current_agent": "Done",
                "logs": final_state.get("logs", []) + ["Workflow finished. Report persisted."],
                "report": final_state.get("report", ""),
                "citations": final_state.get("citations", []),
                "critique": final_state.get("critique", ""),
                "report_id": report_id
            })

    except WebSocketDisconnect:
        pass
    except Exception as e:
        try:
            await websocket.send_json({"error": f"An error occurred: {str(e)}"})
        except Exception:
            pass
