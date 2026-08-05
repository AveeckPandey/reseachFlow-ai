"use client";

import { useState } from "react";

type Props = {
  onSubmit: (query: string) => Promise<void> | void;
  isLoading?: boolean;
};

export default function ResearchForm({
  onSubmit,
  isLoading = false,
}: Props) {
  const [query, setQuery] = useState("");

  const handleSubmit = async () => {
    const trimmedQuery = query.trim();

    if (!trimmedQuery || isLoading) {
      return;
    }

    await onSubmit(trimmedQuery);
  };

  return (
    <div className="space-y-4">
      <textarea
        className="min-h-40 w-full rounded-[24px] border border-[var(--line)] bg-white/80 p-5 outline-none transition focus:border-[var(--accent)]"
        placeholder="Example: Analyze the 2026 India AI startup funding landscape, major players, policy shifts, and near-term risks."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      <button
        onClick={handleSubmit}
        disabled={isLoading || !query.trim()}
        className="rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isLoading ? "Running Research..." : "Generate Report"}
      </button>
    </div>
  );
}
