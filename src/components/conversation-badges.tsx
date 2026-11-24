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
