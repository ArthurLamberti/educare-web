"use client";

import { useActionState, useState, useTransition } from "react";

import { cancelReviewAction, requestReviewAction, saveReviewAction, type ReviewFormState } from "@/app/conversations/actions";
import { Field, FormMessage, inputClass, primaryButtonClass, secondaryButtonClass } from "@/components/form-field";
import type { Conversation, ConversationReview as Review } from "@/lib/conversations";
import { formatDateTime } from "@/lib/datetime";

type Props = {
  conversation: Conversation;
  review: Review | null;
  hasFeedback: boolean;
  role: "STUDENT" | "TEACHER" | "ADMIN";
  timeZone: string;
};

/** The human review of an ended conversation: the student asks for it, the teacher writes it, everyone reads it. */
export function ConversationReview({ conversation, review, hasFeedback, role, timeZone }: Props) {
  if (role === "STUDENT") return <StudentReview conversation={conversation} review={review} hasFeedback={hasFeedback} timeZone={timeZone} />;
  if (role === "TEACHER" && review) return <TeacherReview conversation={conversation} review={review} hasFeedback={hasFeedback} timeZone={timeZone} />;
  return review?.status === "REVIEWED" ? <ReviewCard review={review} timeZone={timeZone} /> : null;
}

function StudentReview({
  conversation,
  review,
  hasFeedback,
  timeZone,
}: {
  conversation: Conversation;
  review: Review | null;
  hasFeedback: boolean;
  timeZone: string;
}) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  if (review?.status === "REVIEWED") return <ReviewCard review={review} timeZone={timeZone} />;

  function run(action: () => Promise<{ message?: string }>) {
    setError(undefined);
    startTransition(async () => {
      const result = await action();
      if (result.message) setError(result.message);
      setConfirming(false);
    });
  }

  return (
    <section aria-label="Revisão do professor" className="flex flex-col gap-2 rounded-lg border border-ink-200 p-4 text-sm dark:border-ink-800">
      {review?.status === "REQUESTED" ? (
        <div className="flex flex-wrap items-center gap-3">
          <span>
            <span aria-hidden="true">👤 </span>
            Revisão pedida{review.requestedAt && ` em ${formatDateTime(review.requestedAt, timeZone)}`}. Seu professor vai ler a conversa.
          </span>
          <button type="button" onClick={() => run(() => cancelReviewAction(conversation.id))} disabled={pending} className="text-xs font-bold text-ink-600 hover:underline disabled:opacity-50 dark:text-ink-400">
            Cancelar pedido
          </button>
        </div>
      ) : confirming ? (
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-bold">
            {conversation.shared ? "Pedir ao seu professor que revise esta conversa?" : "A conversa será compartilhada com seu professor para ele revisar. Continuar?"}
          </span>
          <button type="button" onClick={() => run(() => requestReviewAction(conversation.id))} disabled={pending} className={primaryButtonClass}>
            Pedir revisão
          </button>
          <button type="button" onClick={() => setConfirming(false)} className="text-xs font-bold hover:underline">
            Cancelar
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <span>
            {hasFeedback ? "O feedback e a conversa foram feitos por uma IA." : "Você conversou com uma IA."} Quer a opinião do seu professor?
          </span>
          <button type="button" onClick={() => setConfirming(true)} className={secondaryButtonClass}>
            Pedir revisão do professor
          </button>
        </div>
      )}
      <FormMessage message={error} />
    </section>
  );
}

/** What the teacher wrote, styled as a person's note (never like the AI's content). */
function ReviewCard({ review, timeZone }: { review: Review; timeZone: string }) {
  return (
    <section aria-labelledby="teacher-review-title" className="flex flex-col gap-2 rounded-lg border-2 border-brand-500 bg-white p-4 text-sm dark:bg-ink-900">
      <div className="flex flex-wrap items-baseline gap-x-2">
        <h2 id="teacher-review-title" className="text-lg font-bold">
          <span aria-hidden="true">👤 </span>Revisão do professor
        </h2>
        <span className="text-xs text-ink-500">
          {review.reviewerName}
          {review.updatedAt && ` · ${formatDateTime(review.updatedAt, timeZone)}`}
        </span>
      </div>
      {review.aiFeedbackVerdict === "CORRECT" && <p className="font-bold text-green-800 dark:text-green-300">O professor confirmou o feedback da IA.</p>}
      {review.aiFeedbackVerdict === "HAS_ISSUES" && (
        <div className="flex flex-col gap-1">
          <p className="font-bold text-amber-900 dark:text-amber-200">O professor apontou problemas no feedback da IA:</p>
          <p className="break-words whitespace-pre-wrap">{review.aiFeedbackNotes}</p>
        </div>
      )}
      <p className="break-words whitespace-pre-wrap">{review.comment}</p>
    </section>
  );
}

function TeacherReview({ conversation, review, hasFeedback, timeZone }: { conversation: Conversation; review: Review; hasFeedback: boolean; timeZone: string }) {
  const [editing, setEditing] = useState(review.status === "REQUESTED");
  if (!editing) {
    return (
      <div className="flex flex-col gap-2">
        <ReviewCard review={review} timeZone={timeZone} />
        <div>
          <button type="button" onClick={() => setEditing(true)} className="text-xs font-bold text-brand-700 hover:underline dark:text-brand-300">
            Editar revisão
          </button>
        </div>
      </div>
    );
  }
  return <ReviewForm conversation={conversation} review={review} hasFeedback={hasFeedback} timeZone={timeZone} onCancel={review.status === "REVIEWED" ? () => setEditing(false) : undefined} />;
}

function ReviewForm({
  conversation,
  review,
  hasFeedback,
  timeZone,
  onCancel,
}: {
  conversation: Conversation;
  review: Review;
  hasFeedback: boolean;
  timeZone: string;
  onCancel?: () => void;
}) {
  const [state, formAction, pending] = useActionState<ReviewFormState, FormData>(saveReviewAction.bind(null, conversation.id, hasFeedback), {});
  const values = state.values ?? { comment: review.comment ?? "", verdict: review.aiFeedbackVerdict ?? "", notes: review.aiFeedbackNotes ?? "" };
  const [verdict, setVerdict] = useState(values.verdict);

  return (
    <form action={formAction} className="flex flex-col gap-4 rounded-lg border-2 border-brand-500 p-4 text-sm">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-bold">Sua revisão</h2>
        {review.requestedAt && (
          <p className="text-xs text-ink-500">
            {conversation.studentName} pediu em {formatDateTime(review.requestedAt, timeZone)}.
          </p>
        )}
      </div>
      <FormMessage message={state.message} />

      {hasFeedback && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 font-bold">Sobre o feedback da IA</legend>
          {/* Uncontrolled and re-keyed: React resets a form after its action, which would clear controlled radios. */}
          <div className="flex flex-wrap gap-4" key={`verdict-${values.verdict}`}>
            <label className="flex items-center gap-2">
              <input type="radio" name="verdict" value="CORRECT" defaultChecked={values.verdict === "CORRECT"} onChange={() => setVerdict("CORRECT")} />
              Correto
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" name="verdict" value="HAS_ISSUES" defaultChecked={values.verdict === "HAS_ISSUES"} onChange={() => setVerdict("HAS_ISSUES")} />
              Tem problemas
            </label>
          </div>
          {state.errors?.aiFeedbackVerdict && <span className="text-xs text-pen">{state.errors.aiFeedbackVerdict}</span>}
          {/* Kept in the form when hidden, so switching back keeps the text. */}
          <div className={verdict === "HAS_ISSUES" ? "" : "hidden"}>
            <Field label="O que a IA errou?" error={state.errors?.aiFeedbackNotes}>
              <textarea name="notes" defaultValue={values.notes} key={`notes-${values.notes}`} maxLength={2000} rows={3} className={inputClass} />
            </Field>
          </div>
        </fieldset>
      )}

      <Field label="Seu comentário para o aluno" error={state.errors?.comment}>
        <textarea name="comment" defaultValue={values.comment} key={`comment-${values.comment}`} maxLength={4000} rows={5} required className={inputClass} />
      </Field>

      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className={primaryButtonClass}>
          {pending ? "Salvando…" : "Salvar revisão"}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="text-xs font-bold hover:underline">
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
