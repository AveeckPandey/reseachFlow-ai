FACT_CHECKER_PROMPT = """
You are a senior fact-checking analyst.

Research Topic:
{query}

Research Findings:
{content}

Tasks:

1. Extract key claims
2. Mark each claim:
   - VERIFIED
   - PARTIALLY VERIFIED
   - UNVERIFIED

3. Explain why.

Return markdown.

Example:

Claim:
India AI market is worth $20B.

Status:
VERIFIED

Reason:
Confirmed across multiple sources.
"""