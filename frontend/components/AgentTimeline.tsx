type Props = {
  logs: string[];
};

export default function AgentTimeline({ logs }: Props) {
  return (
    <div className="glass-panel rounded-[28px] p-6">
      <h2 className="mb-4 text-lg font-semibold tracking-[-0.03em]">
        Research Progress
      </h2>

      <div className="space-y-3">
        {logs.length ? (
          logs.map((log, index) => (
            <div
              key={`${index}-${log}`}
              className="rounded-2xl border border-[var(--line)] bg-white/65 px-4 py-3 text-sm"
            >
              [Done] {log}
            </div>
          ))
        ) : (
          <div className="rounded-2xl border border-dashed border-[var(--line)] px-4 py-6 text-sm text-[var(--muted)]">
            Logs will appear here after a research run starts.
          </div>
        )}
      </div>
    </div>
  );
}
