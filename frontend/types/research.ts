export type Citation = {
  source: number;
  url: string;
  title: string;
};

export type Summary = {
  summary: string;
  source: string;
  title: string;
};

export type ResearchResponse = {
  query: string;
  plan: string;
  search_queries: string[];
  search_results: Array<Record<string, unknown>>;
  raw_documents: string[];
  summaries: Summary[];
  verified_facts: string[];
  citations: Citation[];
  report: string;
  critique: string;
  logs: string[];
  current_agent: string;
  progress: number;
};
