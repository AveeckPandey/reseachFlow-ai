PLANNER_PROMPT = """
You are an expert research planner.

Topic:
{query}

Generate 5 focused Google search queries that would help create
a comprehensive research report.

Return ONLY a Python list.

Example:

[
 "AI startups India funding",
 "AI startups India market size",
 "AI startups India government policy",
 "AI startups India future trends",
 "AI startups India top companies"
]
"""