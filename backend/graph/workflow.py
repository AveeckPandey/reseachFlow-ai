from langgraph.graph import END, StateGraph

from graph.state import ResearchState

from agents.critic_agent import critic_agent
from agents.fact_checker import fact_checker_agent
from agents.planner_agent import planner_agent
from agents.search_agent import search_agent
from agents.research_agent import research_agent
from agents.writer_agent import writer_agent

builder = StateGraph(ResearchState)

builder.add_node(
    "planner",
    planner_agent
)

builder.add_node(
    "search",
    search_agent
)

builder.add_node(
    "research",
    research_agent
)

builder.add_node(
    "fact_checker",
    fact_checker_agent
)

builder.add_node(
    "writer",
    writer_agent
)

builder.add_node(
    "critic",
    critic_agent
)

builder.set_entry_point(
    "planner"
)

builder.add_edge(
    "planner",
    "search"
)

builder.add_edge(
    "search",
    "research"
)

builder.add_edge(
    "research",
    "fact_checker"
)

builder.add_edge(
    "fact_checker",
    "writer"
)

builder.add_edge(
    "writer",
    "critic"
)

builder.add_edge(
    "critic",
    END
)

graph = builder.compile()
