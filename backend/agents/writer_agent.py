from utils.logger import add_log, extract_text
from services.llm_service import llm_service
from prompts.writer_prompt import WRITER_PROMPT


def writer_agent(state):

    state["current_agent"] = "Writer Agent"
    add_log(
    state,
    "Generating report..."
)

    state["progress"] = 85

    llm = llm_service.get_llm("writer")

    research_content = ""

    citations = []

    for idx, item in enumerate(
        state["summaries"],
        start=1
    ):

        research_content += (
            f"\n[Source {idx}]\n"
            f"{item['summary']}\n"
        )

        citations.append(
            {
                "source": idx,
                "url": item.get("source", ""),
                "title": item.get("title", "Untitled source")
            }
        )

    prompt = WRITER_PROMPT.format(
        query=state["query"],
        content=research_content,
        verified_facts="\n".join(
            state["verified_facts"]
        )
    )

    response = llm.invoke(prompt)

    state["report"] = extract_text(response.content)

    state["citations"] = citations

    return state
