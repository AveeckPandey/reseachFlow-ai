"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/services/api";
import { FileText, Search, Database, Calendar, ChevronRight } from "lucide-react";

type ReportHeader = {
  id: number;
  query: string;
  created_at: string;
};

export default function DashboardPage() {
  const [reports, setReports] = useState<ReportHeader[]>([]);
  const [loading, setLoading] = useState(true);
  const [quickQuery, setQuickQuery] = useState("");

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      const response = await api.get<ReportHeader[]>("/reports");
      setReports(response.data);
    } catch (err) {
      console.error("Failed to fetch reports:", err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch (e) {
      return dateStr;
    }
  };

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="glass-panel rounded-[32px] p-8 lg:p-10">
        <p className="text-xs uppercase tracking-[0.28em] text-[var(--accent-strong)]">
          Workspace Overview
        </p>
        <h1 className="section-title mt-2">
          Your Intelligent Research Assistant.
        </h1>
        <p className="section-copy mt-4 max-w-2xl">
          Execute multi-agent workflows that plan, search, synthesize, verify,
          and draft reports dynamically. Click on any past report to open interactive Q&A.
        </p>

        {/* Quick Launch Panel */}
        <div className="mt-8 max-w-xl">
          <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--muted)] mb-2">
            Quick Launch Research Run
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="e.g. Impact of AI on software engineering productivity in 2026"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              className="flex-1 rounded-full border border-[var(--line)] bg-white/70 px-5 py-3 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            />
            <Link
              href={`/research?q=${encodeURIComponent(quickQuery)}`}
              className="rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)] flex items-center gap-2"
            >
              <Search size={16} />
              <span>Launch</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="glass-panel rounded-[24px] p-6 flex items-center gap-4">
          <div className="rounded-2xl bg-[var(--accent-soft)] p-3 text-[var(--accent-strong)]">
            <FileText size={24} />
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-[var(--muted)]">Total Reports</p>
            <h3 className="text-2xl font-bold tracking-tight mt-1">{reports.length}</h3>
          </div>
        </div>

        <div className="glass-panel rounded-[24px] p-6 flex items-center gap-4">
          <div className="rounded-2xl bg-amber-100 p-3 text-amber-800">
            <Database size={24} />
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-[var(--muted)]">Vector DB Collections</p>
            <h3 className="text-2xl font-bold tracking-tight mt-1">
              {reports.length > 0 ? reports.length : 0}
            </h3>
          </div>
        </div>

        <div className="glass-panel rounded-[24px] p-6 flex items-center gap-4">
          <div className="rounded-2xl bg-blue-100 p-3 text-blue-800">
            <Calendar size={24} />
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-[var(--muted)]">Last Activity</p>
            <h3 className="text-sm font-bold tracking-tight mt-1 truncate">
              {reports.length > 0 ? formatDate(reports[0].created_at) : "No runs yet"}
            </h3>
          </div>
        </div>
      </div>

      {/* History Grid */}
      <div className="glass-panel rounded-[32px] p-8">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-[var(--muted)]">History</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-[-0.03em]">Recent Research Runs</h2>
          </div>
          <Link
            href="/reports"
            className="text-sm font-semibold text-[var(--accent-strong)] hover:underline flex items-center gap-1"
          >
            <span>View all reports</span>
            <ChevronRight size={16} />
          </Link>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-[var(--muted)]">
            Loading research history...
          </div>
        ) : reports.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--line)] p-12 text-center">
            <FileText className="mx-auto text-[var(--muted)] opacity-50 mb-3" size={40} />
            <h3 className="text-lg font-semibold">No research reports yet</h3>
            <p className="section-copy mt-2 text-sm max-w-md mx-auto">
              Ready to write your first deep-dive report? Launch a new agent run to get started.
            </p>
            <Link
              href="/research"
              className="mt-4 inline-block rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)]"
            >
              Start Research Run
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {reports.slice(0, 4).map((report) => (
              <Link
                key={report.id}
                href={`/reports/${report.id}`}
                className="group block rounded-[24px] border border-[var(--line)] bg-white/60 p-6 transition hover:border-[var(--accent)] hover:bg-white hover:shadow-md"
              >
                <div className="flex flex-col h-full justify-between gap-4">
                  <div>
                    <span className="inline-block rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-strong)] mb-3">
                      Report #{report.id}
                    </span>
                    <h3 className="text-lg font-semibold leading-snug text-[var(--text)] group-hover:text-[var(--accent-strong)] line-clamp-2">
                      {report.query}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-[var(--muted)]">
                    <Calendar size={12} />
                    <span>{formatDate(report.created_at)}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
