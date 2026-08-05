"use client";

export default function Navbar() {
  return (
    <header className="border-b border-[var(--line)] bg-white/45 px-6 py-5 backdrop-blur-xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-[var(--muted)]">ResearchFlow AI</p>
          <h1 className="mt-1 text-lg font-semibold tracking-[-0.03em]">Multi-agent research workspace</h1>
        </div>
      </div>
    </header>
  );
}
