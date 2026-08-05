from typing import Any, TypedDict


class ResearchState(TypedDict):

    query: str

    plan: str

    search_queries: list[str]

    search_results: list

    raw_documents: list

    summaries: list

    verified_facts: list

    citations: list

    report: str

    critique: str

    current_agent: str

    progress: int

    logs: list[str]

    report_id: int