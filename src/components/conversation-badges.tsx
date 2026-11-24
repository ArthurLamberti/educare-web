/** Whether a conversation reached the goal (7 minutes and 6 messages by default). */
export function GoalBadge({ completed }: { completed: boolean }) {
  return completed ? (
    <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-bold text-green-800 dark:bg-green-950 dark:text-green-300">Meta cumprida</span>
  ) : (
    <span className="rounded-full bg-ink-100 px-2 py-0.5 text-xs font-bold text-ink-600 dark:bg-ink-800 dark:text-ink-300">Meta não cumprida</span>
  );
}

export function SharedBadge() {
  return <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-700 dark:bg-ink-800 dark:text-brand-300">Compartilhada</span>;
}

/** Marks content written by the AI; screen readers announce it as such. */
export function AiMark() {
  return (
    <span
      aria-label="Gerado por IA"
      title="Gerado por IA"
      className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-[0.65rem] font-bold tracking-wide text-violet-800 uppercase dark:bg-violet-950 dark:text-violet-300"
    >
      <span aria-hidden="true">✦</span>
      <span aria-hidden="true">IA</span>
    </span>
  );
}

export function FeedbackBadge() {
  return <span className="rounded-full bg-violet-50 px-2 py-0.5 text-xs font-bold text-violet-800 dark:bg-violet-950 dark:text-violet-300">Feedback</span>;
}

export function ReviewBadge({ status }: { status: "NONE" | "REQUESTED" | "REVIEWED" }) {
  if (status === "NONE") return null;
  return status === "REQUESTED" ? (
    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-900 dark:bg-amber-950 dark:text-amber-200">Revisão pedida</span>
  ) : (
    <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-bold text-green-800 dark:bg-green-950 dark:text-green-300">Revisada</span>
  );
}
