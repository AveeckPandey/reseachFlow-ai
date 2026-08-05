"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import AgentStatus from "@/components/AgentStatus";
import AgentTimeline from "@/components/AgentTimeline";
import ResearchForm from "@/components/ResearchForm";
import ReportViewer from "@/components/ReportViewer";
import { getAuthToken } from "@/services/api";
import { ArrowRight, Terminal } from "lucide-react";

function ResearchPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialQuery = searchParams.get("q") ?? "";

  const [query, setQuery] = useState(initialQuery);
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentAgent, setCurrentAgent] = useState("Idle");
  const [logs, setLogs] = useState<string[]>([]);
  const [reportText, setReportText] = useState("");
  const [citationsCount, setCitationsCount] = useState(0);
  const [reportId, setReportId] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (initialQuery) {
      handleResearch(initialQuery);
    }
  }, [initialQuery]);

  const handleResearch = async (searchQuery: string) => {
    setQuery(searchQuery);
    setIsRunning(true);
    setError("");
    setProgress(0);
    setCurrentAgent("Initializing");
    setLogs(["Connecting to research agents..."]);
    setReportText("");
    setCitationsCount(0);
    setReportId(null);

    try {
      const token = await getAuthToken(true);
      if (!token) {
        setError("You must be signed in to perform research.");
        setIsRunning(false);
        return;
      }

      // Compute WebSocket URL based on HTTP API endpoint
      const apiBaseUrl = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000").replace(/\/$/, "");
      const wsProto = apiBaseUrl.startsWith("https") ? "wss" : "ws";
      const wsHost = apiBaseUrl.replace(/^https?:\/\//, "");
      const wsUrl = `${wsProto}://${wsHost}/ws/research?token=${encodeURIComponent(token)}`;

      const socket = new WebSocket(wsUrl);

      socket.onopen = () => {
        setLogs((prev) => [...prev, "Connection established. Sending task strategy..."]);
        socket.send(JSON.stringify({ query: searchQuery }));
      };

      socket.onmessage = (event) => {
        const data = JSON.parse(event.data);

        if (data.error) {
          setError(data.error);
          setIsRunning(false);
          socket.close();
          return;
        }

        // Process message types
        setProgress(data.progress ?? 0);
        setCurrentAgent(data.current_agent ?? "Idle");
        if (data.logs && data.logs.length > 0) {
          setLogs(data.logs);
        }
        if (data.report) {
          setReportText(data.report);
        }
        if (data.citations) {
          setCitationsCount(data.citations.length);
        }
        if (data.report_id) {
          setReportId(data.report_id);
        }

        if (data.type === "complete") {
          setIsRunning(false);
          setLogs((prev) => [...prev, "All agents completed successfully!"]);
          socket.close();
        }
      };

      socket.onerror = (err) => {
        console.error("WebSocket Error:", err);
        setError("A connection error occurred with the research socket.");
        setIsRunning(false);
      };

      socket.onclose = () => {
        setIsRunning(false);
      };

    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to initialize research execution.");
      setIsRunning(false);
    }
  };

  return (
    <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
      <div className="space-y-6">
        <div className="glass-panel rounded-[30px] p-8">
          <p className="mb-3 text-xs uppercase tracking-[0.28em] text-[var(--muted)]">
            New Research Run
          </p>
          <h1 className="section-title">Launch multi-agent workflow</h1>
          <p className="section-copy mt-4">
            Enter a topic, academic review, or competitor name. The system will orchestrate agents
            to planning, searching, fact-checking, and drafting.
          </p>
          <div className="mt-8">
            <ResearchForm onSubmit={handleResearch} isLoading={isRunning} />
          </div>
          {error ? (
            <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : null}
        </div>

        <AgentStatus
          currentAgent={currentAgent}
          progress={progress}
        />
        
        {/* Terminal Live logs */}
        <div className="glass-panel rounded-[28px] p-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] flex items-center gap-2 mb-4">
            <Terminal size={14} />
            <span>Agent System Log Stream</span>
          </h3>
          <AgentTimeline logs={logs} />
        </div>
      </div>

      <div className="glass-panel rounded-[30px] p-8 flex flex-col justify-between min-h-[500px]">
        <div>
          <div className="mb-6 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-[var(--muted)]">
                Live Output Draft
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
                Research Findings
              </h2>
            </div>
            {citationsCount > 0 ? (
              <span className="rounded-full bg-[var(--accent-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent-strong)]">
                {citationsCount} sources
              </span>
            ) : null}
          </div>

          <ReportViewer report={reportText} />
        </div>

        {/* View Details Redirect Button */}
        {reportId && !isRunning && (
          <div className="mt-6 border-t border-[var(--line)] pt-6 flex justify-end">
            <button
              onClick={() => router.push(`/reports/${reportId}`)}
              className="flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)]"
            >
              <span>Open Interactive Report & Chat</span>
              <ArrowRight size={16} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

export default function ResearchPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm text-[var(--muted)]">Loading run workspace...</div>}>
      <ResearchPageContent />
    </Suspense>
  );
}
