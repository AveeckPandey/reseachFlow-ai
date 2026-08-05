from utils.logger import add_log, extract_text
from services.llm_service import llm_service
from prompts.critic_prompt import CRITIC_PROMPT


def critic_agent(state):

    state["current_agent"] = "Critic Agent"
    add_log(
    state,
    "Reviewing report quality..."
    )

    state["progress"] = 95

    llm = llm_service.get_llm("critic")

    prompt = CRITIC_PROMPT.format(
        report=state["report"]
    )

    response = llm.invoke(prompt)

    state["critique"] = extract_text(response.content)

    return state
