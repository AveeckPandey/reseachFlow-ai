# test_serpapi.py

from services.serpapi_service import search_google

results = search_google("AI startups India")

print(results[:3])