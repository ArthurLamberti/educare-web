"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { addVocabularyCardsAction, requestFeedbackAction } from "@/app/conversations/actions";
import { AiMark } from "@/components/conversation-badges";
import { FormMessage, primaryButtonClass, secondaryButtonClass } from "@/components/form-field";
import type { Conversation, ConversationFeedback as Feedback } from "@/lib/conversations";

type Props = {
  conversation: Conversation;
  feedback: Feedback | null;
  /** The student who owns it can generate it; staff only read it. */
  owner: boolean;
  /** The student and their teacher can turn suggested words into the student's flashcards. */
  canAddCards: boolean;
};

/** The AI's feedback on an ended conversation, or the button that generates it once. */
export function ConversationFeedback({ conversation, feedback, owner, canAddCards }: Props) {
  if (feedback) return <FeedbackView feedback={feedback} conversationId={conversation.id} canAddCards={canAddCards} owner={owner} />;
  if (!owner) return null;
  if (conversation.studentMessageCount < conversation.minimumFeedbackMessages) {
    return (
      <section aria-label="Feedback da IA" className="rounded-lg border border-dashed border-ink-300 p-4 text-sm text-ink-600 dark:border-ink-700 dark:text-ink-400">
        O feedback da IA precisa de pelo menos {conversation.minimumFeedbackMessages} mensagens suas. Esta conversa teve{" "}
        {conversation.studentMessageCount}.
      </section>
    );
  }
  return <GenerateFeedback conversationId={conversation.id} />;
}

function GenerateFeedback({ conversationId }: { conversationId: number }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function generate() {
    setError(undefined);
    startTransition(async () => {
      const result = await requestFeedbackAction(conversationId);
      if (result.message) setError(result.message);
      else router.refresh();
    });
  }

  return (
    <section aria-label="Feedback da IA" className="flex flex-col gap-3 rounded-lg border border-violet-200 bg-violet-50/50 p-4 dark:border-violet-900 dark:bg-violet-950/30">
      <div className="flex items-center gap-2">
        <AiMark />
        <h2 className="text-lg font-bold">Feedback da sua conversa</h2>
      </div>
      <p className="text-sm text-ink-600 dark:text-ink-400">
        Uma IA lê suas mensagens e aponta o que foi bem, o que corrigir e palavras úteis. O feedback fica salvo nesta conversa.
      </p>
      <FormMessage message={error} />
      <div>
        <button type="button" onClick={generate} disabled={pending} className={primaryButtonClass}>
          {pending ? "A IA está escrevendo o feedback…" : "Gerar feedback com IA"}
        </button>
      </div>
      {pending && (
        <p role="status" className="text-xs text-ink-500">
          Isso leva alguns segundos.
        </p>
      )}
    </section>
  );
}

/** Sections in a fixed order, everything as plain text. */
function FeedbackView({ feedback, conversationId, canAddCards, owner }: { feedback: Feedback; conversationId: number; canAddCards: boolean; owner: boolean }) {
  return (
    <section aria-labelledby="ai-feedback-title" className="flex flex-col gap-4 rounded-lg border border-violet-200 bg-violet-50/50 p-4 dark:border-violet-900 dark:bg-violet-950/30">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <AiMark />
          <h2 id="ai-feedback-title" className="text-lg font-bold">
            Feedback gerado por IA
          </h2>
        </div>
        <p className="text-xs text-ink-600 dark:text-ink-400">
          Feito por IA ({feedback.model}). Pode conter erros: se algo parecer estranho, peça a revisão do professor.
        </p>
      </div>

      <FeedbackSection title="O que foi bem">
        <ul className="flex list-disc flex-col gap-1 pl-5">
          {feedback.strengths.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      </FeedbackSection>

      {feedback.mistakes.length > 0 && (
        <FeedbackSection title="Para corrigir">
          <ul className="flex flex-col gap-3">
            {feedback.mistakes.map((m, i) => (
              <li key={i} className="flex flex-col gap-0.5">
                <span>
                  <s className="text-pen">{m.original}</s> <span aria-hidden="true">→</span>
                  <span className="sr-only">correção:</span> <span className="font-bold text-green-800 dark:text-green-300">{m.correction}</span>
                </span>
                {m.explanation && <span className="text-ink-600 dark:text-ink-400">{m.explanation}</span>}
              </li>
            ))}
          </ul>
        </FeedbackSection>
      )}

      {feedback.vocabulary.length > 0 && (
        <FeedbackSection title="Vocabulário">
          <Vocabulary items={feedback.vocabulary} conversationId={conversationId} canAdd={canAddCards} owner={owner} />
        </FeedbackSection>
      )}

      <FeedbackSection title="Dica para a próxima">
        <p>{feedback.tip}</p>
      </FeedbackSection>

      {feedback.estimatedLevel && (
        <p className="text-sm">
          <span className="font-bold">Nível estimado pela IA: {feedback.estimatedLevel}</span>{" "}
          <span className="text-ink-500">(estimativa, não é uma nota)</span>
        </p>
      )}
    </section>
  );
}

function FeedbackSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 text-sm break-words whitespace-pre-wrap">
      <h3 className="font-bold">{title}</h3>
      {children}
    </div>
  );
}

type VocabularyItem = Feedback["vocabulary"][number];

/** The suggested words, each addable to the student's flashcards (as AI cards), or all at once. */
function Vocabulary({ items, conversationId, canAdd, owner }: { items: VocabularyItem[]; conversationId: number; canAdd: boolean; owner: boolean }) {
  const [added, setAdded] = useState<Set<number>>(new Set());
  const [result, setResult] = useState<string>();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const inCards = (i: number) => items[i].inFlashcards || added.has(i);
  const missing = items.map((_, i) => i).filter((i) => !inCards(i));
  const whose = owner ? "seus flashcards" : "flashcards do aluno";

  function add(positions: number[]) {
    setError(undefined);
    setResult(undefined);
    startTransition(async () => {
      const response = await addVocabularyCardsAction(conversationId, positions);
      if (!response.data) {
        setError(response.message);
        return;
      }
      setAdded((current) => new Set([...current, ...positions]));
      const { added: fronts, skipped } = response.data;
      const parts: string[] = [];
      if (fronts.length > 0) {
        parts.push(
          `${fronts.length === 1 ? "1 flashcard adicionado" : `${fronts.length} flashcards adicionados`} aos ${whose}, com a marca IA.`,
        );
      }
      if (skipped.length > 0) parts.push(`Já estava${skipped.length === 1 ? "" : "m"} nos flashcards: ${skipped.join(", ")}.`);
      setResult(parts.join(" "));
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-2">
        {items.map((v, i) => (
          <li key={i} className="flex flex-wrap items-start gap-x-3 gap-y-1">
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span>
                <span className="font-bold">{v.term}</span>: {v.meaning}
              </span>
              {v.example && <span className="text-ink-600 italic dark:text-ink-400">{v.example}</span>}
            </span>
            {canAdd &&
              (inCards(i) ? (
                <span className="text-xs font-bold whitespace-nowrap text-green-800 dark:text-green-300">Nos flashcards ✓</span>
              ) : (
                <button
                  type="button"
                  onClick={() => add([i])}
                  disabled={pending}
                  aria-label={`Adicionar "${v.term}" aos flashcards`}
                  className="text-xs font-bold whitespace-nowrap text-brand-700 hover:underline disabled:opacity-50 dark:text-brand-300"
                >
                  + Flashcard
                </button>
              ))}
          </li>
        ))}
      </ul>
      {canAdd && missing.length >= 2 && (
        <div>
          <button type="button" onClick={() => add(missing)} disabled={pending} className={secondaryButtonClass}>
            {pending ? "Adicionando…" : `Adicionar todas aos flashcards (${missing.length})`}
          </button>
        </div>
      )}
      {result && (
        <p role="status" className="text-xs text-green-800 dark:text-green-300">
          {result}
        </p>
      )}
      <FormMessage message={error} />
    </div>
  );
}
