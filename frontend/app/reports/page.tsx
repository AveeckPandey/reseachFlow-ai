"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/services/api";
import { FileText, Search, Calendar, ChevronRight } from "lucide-react";

type ReportHeader = {
  id: number;
  query: string;
  created_at: string;
};

export default function ReportsPage() {
  const [reports, setReports] = useState<ReportHeader[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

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

  const filteredReports = reports.filter((r) =>
    r.query.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <section className="glass-panel rounded-[30px] p-8 lg:p-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--line)] pb-6 mb-8">
        <div>
          <p className="text-xs uppercase tracking-[0.28em] text-[var(--muted)]">
            Archive
          </p>
          <h1 className="section-title mt-2">Saved Reports</h1>
          <p className="section-copy mt-2">
            Access previous research runs, view critiques, export to PDF, and chat with source content.
          </p>
        </div>
        
        {/* Search Filter */}
        <div className="relative w-full sm:w-72">
          <span className="absolute inset-y-0 left-4 flex items-center text-[var(--muted)]">
            <Search size={16} />
          </span>
          <input
            type="text"
            placeholder="Search reports..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-full border border-[var(--line)] bg-white/70 pl-11 pr-4 py-2.5 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[var(--muted)]">
          Loading saved reports...
        </div>
      ) : filteredReports.length === 0 ? (
        <div className="rounded-[24px] border border-dashed border-[var(--line)] p-12 text-center">
          <FileText className="mx-auto text-[var(--muted)] opacity-50 mb-3" size={40} />
          <h3 className="text-lg font-semibold">
            {searchQuery ? "No matching reports" : "No reports generated yet"}
          </h3>
          <p className="section-copy mt-2 text-sm max-w-sm mx-auto">
            {searchQuery
              ? "Try typing another keyword to find your research report."
              : "Launch a new research run to plan, scraping and compiling reports."}
          </p>
          {!searchQuery && (
            <Link
              href="/research"
              className="mt-4 inline-block rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)]"
            >
              Start Research Run
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredReports.map((report) => (
            <Link
              key={report.id}
              href={`/reports/${report.id}`}
              className="group flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-[24px] border border-[var(--line)] bg-white/60 p-6 transition hover:border-[var(--accent)] hover:bg-white hover:shadow-md"
            >
              <div className="space-y-2">
                <span className="inline-block rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-strong)]">
                  Report #{report.id}
                </span>
                <h3 className="text-xl font-semibold leading-snug text-[var(--text)] group-hover:text-[var(--accent-strong)] pr-4">
                  {report.query}
                </h3>
                <div className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
                  <Calendar size={12} />
                  <span>{formatDate(report.created_at)}</span>
                </div>
              </div>
              <div className="flex items-center gap-1 text-sm font-semibold text-[var(--accent-strong)] whitespace-nowrap self-end sm:self-center">
                <span>Open report</span>
                <ChevronRight size={16} className="transition group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
