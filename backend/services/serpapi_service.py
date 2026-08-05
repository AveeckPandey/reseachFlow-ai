import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

try:
    from dotenv import load_dotenv
except ImportError:
    load_dotenv = None

if load_dotenv is not None:
    load_dotenv(BASE_DIR / ".env")
    load_dotenv(BASE_DIR / ".env.local", override=True)


def _get_google_search():
    try:
        from serpapi.google_search import GoogleSearch
        return GoogleSearch
    except ImportError:
        pass

    try:
        from google_search_results import GoogleSearch
        return GoogleSearch
    except ImportError:
        pass

    try:
        from serpapi import GoogleSearch
        return GoogleSearch
    except ImportError as exc:
        raise ImportError(
            "SerpAPI client is not installed. Install `google-search-results` "
            "in the active backend environment."
        ) from exc


def search_google(query):
    api_key = os.getenv("SERPAPI_API_KEY")

    if not api_key:
        return []

    GoogleSearch = _get_google_search()

    params = {
        "q": query,
        "api_key": api_key
    }

    search = GoogleSearch(params)

    results = search.get_dict()

    return results.get("organic_results", [])
