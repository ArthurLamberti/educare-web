"use client";

import { useActionState } from "react";

import { saveConversationLimit, type ConversationLimitState } from "@/app/students/actions";
import { FormMessage, inputClass, secondaryButtonClass } from "@/components/form-field";

type Props = { studentId: number; conversationsPerDay: number | null; effective: number };

/** The student's daily AI conversations; empty follows the school default. Saved apart from the student form. */
export function ConversationLimitForm({ studentId, conversationsPerDay, effective }: Props) {
  const [state, formAction, pending] = useActionState<ConversationLimitState, FormData>(saveConversationLimit.bind(null, studentId), {});
  const value = state.value ?? (conversationsPerDay === null ? "" : String(conversationsPerDay));

  return (
    <form action={formAction} className="flex max-w-lg flex-col gap-3 rounded-lg border border-ink-200 p-4 dark:border-ink-800">
      <h2 className="text-lg">Conversação com IA</h2>
      <FormMessage message={state.message} />
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Conversas por dia
        <span className="flex items-center gap-3">
          <input
            name="conversationsPerDay"
            type="number"
            min={0}
            max={50}
            step={1}
            defaultValue={value}
            key={value}
            placeholder="Padrão"
            className={`${inputClass} max-w-28`}
          />
          <span className="text-xs font-normal text-ink-500">
            {conversationsPerDay === null ? `Padrão da escola: ${effective}` : `Vale ${effective} por dia. Deixe vazio para usar o padrão.`}
          </span>
        </span>
        {state.error && <span className="text-xs font-normal text-pen">{state.error}</span>}
      </label>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className={secondaryButtonClass}>
          Salvar limite
        </button>
        {state.saved && !pending && (
          <span role="status" className="text-sm text-green-700 dark:text-green-300">
            Limite salvo.
          </span>
        )}
      </div>
    </form>
  );
}
