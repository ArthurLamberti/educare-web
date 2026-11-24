"use client";

import { useState, useTransition } from "react";

import { deleteTopicAction, saveTopicAction, type TopicResult } from "@/app/conversations/actions";
import { Field, FormMessage, inputClass, primaryButtonClass, secondaryButtonClass } from "@/components/form-field";

type Topic = { id: number; title: string; description: string | null };

const linkButton = "text-xs font-bold hover:underline disabled:opacity-50";

/** Create, edit and delete the teacher's own suggested topics. */
export function ConversationTopicManager({ topics }: { topics: Topic[] }) {
  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <TopicForm key={topics.length} />
      {topics.length === 0 ? (
        <p className="text-sm text-ink-500">Você ainda não criou temas. Seus alunos veem as sugestões da plataforma.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-ink-100 rounded-lg border border-ink-200 dark:divide-ink-900 dark:border-ink-800">
          {topics.map((t) => (
            <TopicRow key={`${t.id}-${t.title}-${t.description}`} topic={t} />
          ))}
        </ul>
      )}
    </div>
  );
}

/** New topic when `topic` is absent, otherwise editing it. */
function TopicForm({ topic, onDone }: { topic?: Topic; onDone?: () => void }) {
  const [title, setTitle] = useState(topic?.title ?? "");
  const [description, setDescription] = useState(topic?.description ?? "");
  const [result, setResult] = useState<TopicResult>({});
  const [pending, startTransition] = useTransition();

  function save(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const saved = await saveTopicAction(topic?.id ?? null, title, description);
      setResult(saved);
      if (saved.topic) {
        if (!topic) {
          setTitle("");
          setDescription("");
        }
        onDone?.();
      }
    });
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-3">
      <FormMessage message={result.message} />
      <Field label={topic ? "Título" : "Novo tema"} error={result.errors?.title}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} placeholder="Ex.: Meu bairro" className={inputClass} autoFocus={!!topic} />
      </Field>
      <Field label="Descrição (opcional)" error={result.errors?.description}>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={500}
          rows={2}
          placeholder="Ajuda a IA e o aluno a entenderem o tema"
          className={inputClass}
        />
      </Field>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending || !title.trim()} className={topic ? secondaryButtonClass : primaryButtonClass}>
          {topic ? "Salvar" : "Adicionar"}
        </button>
        {onDone && (
          <button type="button" onClick={onDone} className={linkButton}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}

function TopicRow({ topic }: { topic: Topic }) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState<string>();
  const [pending, startTransition] = useTransition();

  function remove() {
    startTransition(async () => {
      const result = await deleteTopicAction(topic.id);
      if (result.message) setMessage(result.message);
    });
  }

  if (editing) {
    return (
      <li className="px-4 py-3">
        <TopicForm topic={topic} onDone={() => setEditing(false)} />
      </li>
    );
  }

  return (
    <li className="flex flex-col gap-2 px-4 py-3 text-sm">
      <div className="flex flex-wrap items-start gap-3">
        <span className="flex flex-col">
          <span className="font-bold">{topic.title}</span>
          {topic.description && <span className="text-xs text-ink-500">{topic.description}</span>}
        </span>
        <span className="ml-auto flex gap-3">
          {confirming ? (
            <>
              <span className="text-xs">Excluir? As conversas que já usaram este tema não mudam.</span>
              <button type="button" onClick={remove} disabled={pending} className={`${linkButton} text-pen`}>
                Excluir
              </button>
              <button type="button" onClick={() => setConfirming(false)} className={linkButton}>
                Cancelar
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => setEditing(true)} className={`${linkButton} text-brand-600`}>
                Editar
              </button>
              <button type="button" onClick={() => setConfirming(true)} className={`${linkButton} text-pen`}>
                Excluir
              </button>
            </>
          )}
        </span>
      </div>
      {message && <span className="text-xs text-pen">{message}</span>}
    </li>
  );
}
