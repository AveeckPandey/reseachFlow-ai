def add_log(state, message):
    if "logs" not in state:
        state["logs"] = []

    state["logs"].append(message)
    return state


def extract_text(content) -> str:
    """
    Safely extracts a string from LangChain AIMessage content,
    handling both raw strings and structured list of content blocks.
    """
    if isinstance(content, str):
        return content
    elif isinstance(content, list):
        text_parts = []
        for part in content:
            if isinstance(part, str):
                text_parts.append(part)
            elif isinstance(part, dict) and "text" in part:
                text_parts.append(part["text"])
        return "".join(text_parts)
    elif content is None:
        return ""
    return str(content)