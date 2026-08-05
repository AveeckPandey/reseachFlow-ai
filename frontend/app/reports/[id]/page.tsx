"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import api from "@/services/api";
import ReactMarkdown from "react-markdown";
import { FileDown, MessageSquare, Send, BookOpen, ExternalLink, ArrowLeft } from "lucide-react";

type Citation = {
  url: string;
  title: string;
};

type ReportDetails = {
  id: number;
  query: string;
  report: string;
  critique: string;
  created_at: string;
};

type ChatMessage = {
  sender: "user" | "ai";
  text: string;
  sources?: Citation[];
};

export default function ReportDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [report, setReport] = useState<ReportDetails | null>(null);
  const [citations, setCitations] = useState<Citation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Chat states
  const [chatInput, setChatInput] = useState("");
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
    {
      sender: "ai",
      text: "Hello! I am your research assistant. Ask me anything about the source documents and data gathered for this report.",
    },
  ]);
  const [sendingChat, setSendingChat] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchReportDetails();
  }, [id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory]);

  const fetchReportDetails = async () => {
    try {
      const response = await api.get<ReportDetails>(`/reports/${id}`);
      console.log("AXIOS RECEIVED REPORT TYPE:", typeof response.data.report, response.data.report);
      console.log("AXIOS RECEIVED CRITIQUE TYPE:", typeof response.data.critique, response.data.critique);
      setReport(response.data);
      
      // Parse citations from report summaries/metadata if we can
      const urlsFound = extractCitationsFromReport(response.data.report);
      setCitations(urlsFound);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.detail || "Report not found.");
    } finally {
      setLoading(false);
    }
  };
  const extractCitationsFromReport = (markdownText: string): Citation[] => {
    const citationList: Citation[] = [];
    const linkRegex = /\[([^\]]+)\]\((https?:\/\/[^\)]+)\)/g;
    let match;
    const seenUrls = new Set<string>();

    while ((match = linkRegex.exec(markdownText)) !== null) {
      const title = match[1];
      const url = match[2];
      if (!seenUrls.has(url)) {
        seenUrls.add(url);
        citationList.push({ title, url });
      }
    }
    return citationList;
  };

  const handleDownloadPDF = async () => {
    try {
      const response = await api.get(`/reports/${id}/export`, {
        responseType: "blob",
      });
      const blob = new Blob([response.data], { type: "application/pdf" });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.setAttribute("download", `ResearchFlow_Report_${id}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error("Failed to export PDF:", err);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || sendingChat) return;

    const userMessage = chatInput.trim();
    setChatInput("");
    setChatHistory((prev) => [...prev, { sender: "user", text: userMessage }]);
    setSendingChat(true);

    try {
      const response = await api.post<{ answer: string; sources: Citation[] }>(
        `/reports/${id}/chat`,
        { message: userMessage }
      );
      
      setChatHistory((prev) => [
        ...prev,
        {
          sender: "ai",
          text: response.data.answer,
          sources: response.data.sources,
        },
      ]);
    } catch (err) {
      console.error(err);
      setChatHistory((prev) => [
        ...prev,
        {
          sender: "ai",
          text: "Sorry, I had trouble searching the database for that question.",
        },
      ]);
    } finally {
      setSendingChat(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-[var(--muted)]">Loading report details...</div>;
  }

  if (error || !report) {
    return (
      <div className="glass-panel rounded-[30px] p-12 text-center max-w-lg mx-auto mt-8">
        <h3 className="text-xl font-semibold text-red-700">Error</h3>
        <p className="section-copy mt-2">{error || "Report not found."}</p>
        <button
          onClick={() => router.push("/")}
          className="mt-6 rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)]"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  console.log("--- DEBUG RENDER ---");
  console.log("report:", typeof report, report);
  if (report) {
    console.log("report.report type:", typeof report.report, "value:", report.report);
    console.log("report.critique type:", typeof report.critique, "value:", report.critique);
  }
  console.log("citations type:", typeof citations, "value:", citations);
  console.log("chatHistory type:", typeof chatHistory, "value:", chatHistory);

  return (
    <div className="space-y-6">

      {/* Back Button and Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={() => router.push("/reports")}
          className="flex items-center gap-2 text-sm font-semibold text-[var(--muted)] hover:text-[var(--text)] transition"
        >
          <ArrowLeft size={16} />
          <span>Back to Reports</span>
        </button>

        <button
          onClick={handleDownloadPDF}
          className="flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)]"
        >
          <FileDown size={16} />
          <span>Export Report PDF</span>
        </button>
      </div>

      {/* Main Grid */}
      <div className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
        
        {/* Report Content */}
        <div className="space-y-6">
          <div className="glass-panel rounded-[32px] p-8 lg:p-10">
            <span className="inline-block rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent-strong)] mb-4">
              Report #{report.id}
            </span>
            <h1 className="text-3xl font-bold tracking-tight text-[var(--text)] leading-tight">
              {report.query}
            </h1>
            <div className="border-t border-[var(--line)] my-6"></div>
            
            <div className="markdown prose max-w-none text-[var(--text)]">
              <ReactMarkdown>
                {typeof report.report === "string" 
                  ? report.report 
                  : typeof report.report === "object" && report.report !== null
                    ? (report.report as any).text || JSON.stringify(report.report)
                    : ""}
              </ReactMarkdown>
            </div>
          </div>

          {report.critique && (
            <div className="glass-panel rounded-[32px] p-8 bg-amber-50/45">
              <h2 className="text-2xl font-bold tracking-[-0.03em] text-amber-950 flex items-center gap-2">
                Expert Review & Critique
              </h2>
              <p className="text-sm text-[var(--muted)] mt-1">
                Compiled during the final validation step of the agent run.
              </p>
              <div className="border-t border-amber-200/40 my-4"></div>
              <div className="markdown prose max-w-none text-amber-900/90 whitespace-pre-line italic">
                <ReactMarkdown>
                  {typeof report.critique === "string"
                    ? report.critique
                    : typeof report.critique === "object" && report.critique !== null
                      ? (report.critique as any).text || JSON.stringify(report.critique)
                      : ""}
                </ReactMarkdown>
              </div>
            </div>
          )}

        </div>

        {/* Sidebar RAG Chat and Citations */}
        <div className="space-y-6">
          
          {/* Citations List */}
          <div className="glass-panel rounded-[28px] p-6">
            <h3 className="text-sm uppercase tracking-[0.2em] text-[var(--muted)] font-semibold flex items-center gap-2">
              <BookOpen size={16} />
              <span>Reference Sources</span>
            </h3>
            
            {citations.length === 0 ? (
              <p className="text-xs text-[var(--muted)] mt-3">No inline source URLs indexed in this report.</p>
            ) : (
              <div className="mt-4 space-y-2.5 max-h-48 overflow-y-auto pr-1">
                {citations.map((c, i) => (
                  <a
                    key={i}
                    href={c.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-white/65 px-4 py-2 text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] hover:bg-white transition"
                  >
                    <span className="truncate max-w-[200px]">{c.title || c.url}</span>
                    <ExternalLink size={12} className="text-[var(--muted)] flex-shrink-0" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* RAG Q&A Chat Module */}
          <div className="glass-panel rounded-[28px] p-6 flex flex-col h-[520px]">
            <div className="flex items-center gap-2 border-b border-[var(--line)] pb-4 mb-4">
              <MessageSquare className="text-[var(--accent)]" size={18} />
              <div>
                <h3 className="text-sm font-semibold text-[var(--text)]">Chat with Research</h3>
                <p className="text-[10px] text-[var(--muted)]">Powered by Vector Search (RAG)</p>
              </div>
            </div>

            {/* Message Area */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-1 mb-4 text-sm">
              {chatHistory.map((msg, i) => (
                <div
                  key={i}
                  className={`flex flex-col ${
                    msg.sender === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`rounded-2xl px-4 py-2.5 max-w-[85%] leading-relaxed ${
                      msg.sender === "user"
                        ? "bg-[var(--accent)] text-white rounded-br-none"
                        : "bg-white border border-[var(--line)] text-[var(--text)] rounded-bl-none shadow-sm"
                    }`}
                  >
                    {msg.text}
                  </div>
                  
                  {/* Citations block for AI responses */}
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1 max-w-[85%]">
                      {msg.sources.map((s, idx) => (
                        <a
                          key={idx}
                          href={s.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[9px] font-semibold text-[var(--accent-strong)] hover:underline"
                        >
                          <span>Doc {idx + 1}</span>
                          <ExternalLink size={8} />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              
              {sendingChat && (
                <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                  <div className="h-2 w-2 animate-bounce bg-[var(--accent)] rounded-full"></div>
                  <div className="h-2 w-2 animate-bounce bg-[var(--accent)] rounded-full [animation-delay:0.2s]"></div>
                  <div className="h-2 w-2 animate-bounce bg-[var(--accent)] rounded-full [animation-delay:0.4s]"></div>
                  <span>Searching sources...</span>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Input Form */}
            <form onSubmit={handleSendChat} className="flex gap-2 pt-2 border-t border-[var(--line)]">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask about this topic..."
                className="flex-1 rounded-full border border-[var(--line)] bg-white/70 px-4 py-2 text-xs focus:border-[var(--accent)] focus:outline-none"
                disabled={sendingChat}
              />
              <button
                type="submit"
                disabled={!chatInput.trim() || sendingChat}
                className="rounded-full bg-[var(--accent)] p-2 text-white hover:bg-[var(--accent-strong)] transition disabled:opacity-40"
              >
                <Send size={14} />
              </button>
            </form>
          </div>

        </div>
      </div>
    </div>
  );
}
