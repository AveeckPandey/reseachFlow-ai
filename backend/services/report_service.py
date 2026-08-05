from database.session import SessionLocal
from database.models import ResearchReport


def save_report(state):

    db = SessionLocal()

    report = ResearchReport(
        query=state["query"],
        report=state["report"],
        critique=state["critique"]
    )

    db.add(report)

    db.commit()

    db.refresh(report)

    db.close()

    return report.id