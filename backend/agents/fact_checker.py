from utils.logger import add_log, extract_text
from services.llm_service import llm_service
from prompts.fact_checker_prompt import FACT_CHECKER_PROMPT


def fact_checker_agent(state):

    state["current_agent"] = "Fact Checker"
    add_log(
    state,
    "Verifying claims..."
    )
    state["progress"] = 65

    llm = llm_service.get_llm("fact_checker")

    content = "\n\n".join(
        item.get("summary", "")
        for item in state["summaries"]
    )

    prompt = FACT_CHECKER_PROMPT.format(
        query=state["query"],
        content=content
    )

    response = llm.invoke(prompt)

    state["verified_facts"] = [
        extract_text(response.content)
    ]

    return state
