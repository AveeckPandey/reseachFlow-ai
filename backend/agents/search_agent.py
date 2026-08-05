from utils.logger import add_log
from services.serpapi_service import search_google


def search_agent(state):

    state["current_agent"] = "Search Agent"
    add_log(
    state,
    f"Searching {len(state['search_queries'])} queries..."
    )
    state["progress"] = 25

    all_results = []

    for query in state["search_queries"]:

        results = search_google(query)

        all_results.extend(results)

    unique_links = set()

    filtered_results = []

    for result in all_results:

        link = result.get("link")

        if not link:
            continue

        if link not in unique_links:

            unique_links.add(link)

            filtered_results.append(result)

    state["search_results"] = filtered_results

    return state
