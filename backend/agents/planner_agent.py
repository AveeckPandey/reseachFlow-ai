import ast
from utils.logger import add_log, extract_text
from services.llm_service import llm_service
from prompts.planner_prompt import PLANNER_PROMPT


def planner_agent(state):

    state["current_agent"] = "Planner Agent"
    add_log(
    state,
    "Creating research strategy..."
    )
    state["progress"] = 10

    llm = llm_service.get_llm("planner")

    prompt = PLANNER_PROMPT.format(
        query=state["query"]
    )

    response = llm.invoke(prompt)
    content_str = extract_text(response.content)

    try:
        search_queries = ast.literal_eval(
            content_str
        )

    except Exception:
        search_queries = [
            state["query"]
        ]

    state["search_queries"] = search_queries

    state["plan"] = content_str

    return state