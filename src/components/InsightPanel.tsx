import type { Insight } from "@/lib/insight";
import { AlertIcon } from "./icons";

export function InsightPanel({ insight }: { insight: Exclude<Insight, { kind: "empty" }> }) {
  const flagged = insight.kind === "high-return";
  return (
    <section
      aria-labelledby="insight-heading"
      className={`rounded-2xl border bg-card p-4 sm:p-5 ${flagged ? "border-alert/50" : "border-line"}`}
    >
      <h2 id="insight-heading" className="flex items-center gap-2 text-base font-semibold">
        {flagged && <AlertIcon className="h-4 w-4 text-alert" />}
        What stands out
      </h2>
      <dl className="mt-3 space-y-4 text-sm leading-6">
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Finding</dt>
          <dd className="num mt-1">{insight.finding}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Next step</dt>
          <dd className="num mt-1">{insight.nextStep}</dd>
        </div>
      </dl>
      {insight.note && <p className="num mt-4 border-t border-line pt-3 text-xs leading-5 text-ink-soft">{insight.note}</p>}
      <p className="mt-3 text-xs leading-5 text-ink-soft">
        Computed from the filtered data. It shows where returns are high, not why.
      </p>
    </section>
  );
}
