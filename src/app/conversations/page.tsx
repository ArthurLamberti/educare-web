import type { Metadata } from "next";
import Link from "next/link";

import { FeedbackBadge, GoalBadge, ReviewBadge, SharedBadge } from "@/components/conversation-badges";
import { LevelBadge } from "@/components/level-badge";
import { requireUser } from "@/lib/auth";
import { formatDuration } from "@/lib/conversation-format";
import { getConversationQuota, listConversationLanguages, listConversations, type Conversation } from "@/lib/conversations";
import { formatDateTime } from "@/lib/datetime";

export const metadata: Metadata = { title: "Conversação" };

const PAGE_SIZE = 20;

/**
 * Students: today's quota, the open conversation and the history. Staff: conversations shared with them, or with
 * `?review=REQUESTED` the ones waiting for a review (oldest request first).
 */
export default async function ConversationsPage({ searchParams }: PageProps<"/conversations">) {
  const user = await requireUser();
  const isStudent = user.role === "STUDENT";
  const { page, studentId, review } = await searchParams;
  const pageNumber = Math.max(0, Number(page) || 0);
  const student = !isStudent && Number(studentId) > 0 ? Number(studentId) : undefined;
  const pending = !isStudent && review === "REQUESTED";

  const [conversations, languages, quota] = await Promise.all([
    listConversations(pageNumber, PAGE_SIZE, student, pending ? "REQUESTED" : undefined),
    listConversationLanguages(),
    isStudent ? getConversationQuota() : null,
  ]);
  const languageName = (code: string) => languages.find((l) => l.code === code)?.name ?? code;
  // Starting a conversation ends the previous one, so an open conversation is always the newest.
  const open = isStudent && pageNumber === 0 && conversations.content[0]?.status === "OPEN" ? conversations.content[0] : null;
  const history = conversations.content.filter((c) => c !== open);
  const studentName = student ? conversations.content[0]?.studentName : undefined;

  const pageLink = (n: number) => {
    const params = new URLSearchParams({ page: String(n) });
    if (student) params.set("studentId", String(student));
    if (pending) params.set("review", "REQUESTED");
    return `/conversations?${params}`;
  };
  const tab = (active: boolean) =>
    `rounded-md px-3 py-1.5 text-sm font-bold ${active ? "bg-brand-600 text-white" : "text-brand-700 hover:underline dark:text-brand-300"}`;

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          {student && <Link href="/students" className="text-sm text-ink-500 hover:underline">← Alunos</Link>}
          <h1 className="text-2xl font-bold">
            {isStudent ? "Conversação" : pending ? "Revisões pendentes" : studentName ? `Conversas de ${studentName}` : "Conversas compartilhadas"}
          </h1>
          {!isStudent && (
            <p className="text-sm text-ink-500">
              {pending
                ? "Conversas com a IA que seus alunos pediram para você revisar, do pedido mais antigo para o mais novo."
                : "Só aparecem as conversas que o aluno compartilhou com você."}
            </p>
          )}
        </div>
        {user.role === "TEACHER" && (
          <Link href="/conversations/topics" className="text-sm font-bold text-brand-600 hover:underline">
            Temas sugeridos
          </Link>
        )}
      </div>

      {!isStudent && !student && (
        <nav aria-label="Filtro" className="flex gap-2">
          <Link href="/conversations" aria-current={!pending ? "page" : undefined} className={tab(!pending)}>
            Compartilhadas
          </Link>
          <Link href="/conversations?review=REQUESTED" aria-current={pending ? "page" : undefined} className={tab(pending)}>
            Revisões pendentes
          </Link>
        </nav>
      )}

      {quota && (
        <div className="flex flex-wrap items-center gap-4 rounded-lg border border-ink-200 p-4 dark:border-ink-800">
          <p className="text-sm">
            {quota.remaining > 0 ? (
              <>
                <span className="font-bold">
                  {quota.remaining} de {quota.limit}
                </span>{" "}
                {quota.limit === 1 ? "conversa disponível" : "conversas disponíveis"} hoje.
              </>
            ) : (
              <>Você já usou as conversas de hoje. Amanhã tem mais; se quiser conversar mais vezes, fale com seu professor.</>
            )}
          </p>
          {quota.remaining > 0 ? (
            <Link href="/conversations/new" className="ml-auto rounded-md bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-500">
              Nova conversa
            </Link>
          ) : (
            <span aria-disabled className="ml-auto cursor-not-allowed rounded-md bg-brand-600 px-4 py-2 text-sm font-bold text-white opacity-50">
              Nova conversa
            </span>
          )}
        </div>
      )}

      {open && (
        <Link
          href={`/conversations/${open.id}`}
          className="group flex flex-wrap items-center gap-3 rounded-lg border-2 border-brand-500 bg-white px-4 py-3 dark:bg-ink-900"
        >
          <span className="rounded-full bg-highlight px-2 py-0.5 text-xs font-bold text-ink-900">Em andamento</span>
          <span className="font-bold">{open.topic}</span>
          <span className="text-sm text-ink-500">
            {languageName(open.language)} · {formatDuration(open.durationSeconds)} de {formatDuration(open.minimumSeconds)}
          </span>
          <span className="ml-auto text-sm font-bold text-brand-700 group-hover:underline dark:text-brand-300">Continuar</span>
        </Link>
      )}

      {history.length === 0 && !open ? (
        <p className="text-ink-500">
          {isStudent ? "Você ainda não conversou com a IA." : pending ? "Nenhuma conversa para revisar." : "Nenhuma conversa compartilhada ainda."}
        </p>
      ) : (
        history.length > 0 && (
          <ul className="flex flex-col divide-y divide-ink-100 rounded-lg border border-ink-200 dark:divide-ink-900 dark:border-ink-800">
            {history.map((c) => (
              <HistoryRow
                key={c.id}
                conversation={c}
                language={languageName(c.language)}
                zone={user.tenant.timeZone}
                showStudent={!isStudent && !student}
                showRequest={pending}
              />
            ))}
          </ul>
        )
      )}

      {conversations.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-ink-500">
            Página {conversations.number + 1} de {conversations.totalPages} · {conversations.totalElements} conversas
          </span>
          <div className="flex gap-2">
            {conversations.number > 0 && <Link href={pageLink(conversations.number - 1)} className="hover:underline">← Anterior</Link>}
            {conversations.number + 1 < conversations.totalPages && (
              <Link href={pageLink(conversations.number + 1)} className="hover:underline">Próxima →</Link>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function HistoryRow({
  conversation: c,
  language,
  zone,
  showStudent,
  showRequest,
}: {
  conversation: Conversation;
  language: string;
  zone: string;
  showStudent: boolean;
  showRequest: boolean;
}) {
  return (
    <li>
      <Link href={`/conversations/${c.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-sm hover:bg-ink-50 dark:hover:bg-ink-900">
        <span className="flex flex-col">
          <span className="font-bold">{c.topic}</span>
          <span className="flex items-center gap-2 text-xs text-ink-500">
            {showStudent && <span className="font-bold">{c.studentName} ·</span>}
            {language}
            {c.level && <LevelBadge level={c.level} />}· {formatDateTime(c.startedAt, zone)} · {formatDuration(c.durationSeconds)}
          </span>
          {showRequest && c.reviewRequestedAt && <span className="text-xs text-ink-500">Revisão pedida em {formatDateTime(c.reviewRequestedAt, zone)}</span>}
        </span>
        <span className="ml-auto flex flex-wrap items-center gap-2">
          <GoalBadge completed={c.completed} />
          {c.hasFeedback && <FeedbackBadge />}
          <ReviewBadge status={c.reviewStatus} />
          {c.shared && <SharedBadge />}
        </span>
      </Link>
    </li>
  );
}
