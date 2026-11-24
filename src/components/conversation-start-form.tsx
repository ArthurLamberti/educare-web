"use client";

import { useActionState, useState } from "react";

import { startConversationAction, type StartFormState } from "@/app/conversations/actions";
import { AiMark } from "@/components/conversation-badges";
import { Field, FormMessage, inputClass, primaryButtonClass } from "@/components/form-field";

type Topic = { id: number; title: string; description: string | null; source: "PLATFORM" | "TEACHER" };

type Props = {
  languages: { code: string; name: string }[];
  levels: { id: number; code: string; name: string }[];
  topics: Topic[];
  /** The student has an open conversation, which starting ends. */
  hasOpen: boolean;
};

/** Language, optional level and topic: a suggested one or the student's own. */
export function ConversationStartForm({ languages, levels, topics, hasOpen }: Props) {
  const [state, formAction, pending] = useActionState<StartFormState, FormData>(startConversationAction, {});
  const values = state.values;
  const [topic, setTopic] = useState(values?.topic ?? "");
  const teacherTopics = topics.filter((t) => t.source === "TEACHER");
  const platformTopics = topics.filter((t) => t.source === "PLATFORM");

  return (
    <form action={formAction} className="flex max-w-2xl flex-col gap-5">
      <p className="flex items-center gap-2 rounded-md bg-violet-50 px-3 py-2 text-sm text-violet-900 dark:bg-violet-950 dark:text-violet-200">
        <AiMark />
        Você vai conversar por escrito com uma IA, não com uma pessoa. Ela pode errar; seu professor pode revisar a conversa depois.
      </p>
      <FormMessage message={state.message} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Idioma" error={state.errors?.language}>
          <select name="language" required defaultValue={values?.language ?? ""} key={`lang-${values?.language}`} className={inputClass}>
            <option value="" disabled>
              Escolha…
            </option>
            {languages.map((l) => (
              <option key={l.code} value={l.code}>
                {l.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Nível (opcional)">
          <select name="levelId" defaultValue={values?.levelId ?? ""} key={`level-${values?.levelId}`} className={inputClass}>
            <option value="">Sem nível: a IA se adapta a você</option>
            {levels.map((l) => (
              <option key={l.id} value={l.id}>
                {l.code} · {l.name}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-bold">Tema</legend>
        {teacherTopics.length > 0 && <TopicGroup title="Do seu professor" topics={teacherTopics} selected={topic} onSelect={setTopic} />}
        <TopicGroup title="Sugestões" topics={platformTopics} selected={topic} onSelect={setTopic} />
        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm font-bold">
            <input type="radio" name="topic" value="custom" checked={topic === "custom"} onChange={() => setTopic("custom")} />
            Outro tema
          </label>
          {topic === "custom" && (
            <input
              name="customTopic"
              maxLength={200}
              autoFocus
              defaultValue={values?.customTopic}
              placeholder="Ex.: Meu time de futebol"
              aria-label="Seu tema"
              className={inputClass}
            />
          )}
        </div>
        {state.errors?.topic && <span className="text-xs text-pen">{state.errors.topic}</span>}
      </fieldset>

      {hasOpen && (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          Você tem uma conversa aberta. Ao começar outra, ela será encerrada.
        </p>
      )}

      <div>
        <button type="submit" disabled={pending} className={primaryButtonClass}>
          {pending ? "Começando…" : "Começar conversa"}
        </button>
      </div>
    </form>
  );
}

function TopicGroup({ title, topics, selected, onSelect }: { title: string; topics: Topic[]; selected: string; onSelect: (id: string) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-xs font-bold tracking-wide text-ink-500 uppercase">{title}</h3>
      <div className="grid gap-2 sm:grid-cols-2">
        {topics.map((t) => {
          const value = String(t.id);
          const checked = selected === value;
          return (
            <label
              key={t.id}
              className={`flex cursor-pointer gap-2 rounded-md border px-3 py-2 text-sm ${
                checked ? "border-brand-500 bg-brand-50 dark:bg-ink-900" : "border-ink-200 hover:border-brand-400 dark:border-ink-800"
              }`}
            >
              <input type="radio" name="topic" value={value} checked={checked} onChange={() => onSelect(value)} className="mt-1" />
              <span className="flex flex-col">
                <span className="font-bold">{t.title}</span>
                {t.description && <span className="text-xs text-ink-500">{t.description}</span>}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
