import Link from "next/link";

const navItems = [
  { href: "/", label: "Overview" },
  { href: "/research", label: "Research Run" },
  { href: "/reports", label: "Reports" },
];

export default function Sidebar() {
  return (
    <aside className="border-r border-[var(--line)] bg-[#f8f1e7]/85 p-6 backdrop-blur-xl">
      <div className="glass-panel rounded-[28px] p-6">
        <p className="text-xs uppercase tracking-[0.3em] text-[var(--muted)]">
          Control Deck
        </p>
        <h2 className="mt-3 text-2xl font-semibold tracking-[-0.04em]">
          ResearchFlow
        </h2>
        <p className="section-copy mt-3 text-sm">
          Navigate the app, launch a new run, and review generated output.
        </p>

        <nav className="mt-8 space-y-2">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="block rounded-2xl border border-[var(--line)] bg-white/70 px-4 py-3 text-sm font-medium transition hover:border-[var(--accent)] hover:bg-white"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </aside>
  );
}
