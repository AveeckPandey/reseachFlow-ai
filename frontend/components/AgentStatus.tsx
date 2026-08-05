type Props = {
  currentAgent: string;
  progress: number;
};

export default function AgentStatus({ currentAgent, progress }: Props) {
  return (
    <div className="glass-panel rounded-[28px] p-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold tracking-[-0.03em]">
          Agent Status
        </h2>
        <span className="rounded-full bg-[var(--accent-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent-strong)]">
          {progress}%
        </span>
      </div>

      <p className="mt-4 text-sm text-[var(--muted)]">Current stage</p>
      <p className="mt-1 text-xl font-medium">{currentAgent || "Idle"}</p>
    </div>
  );
}
