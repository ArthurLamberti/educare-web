"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { endConversationAction, sendMessageAction, shareAction, translateAction } from "@/app/conversations/actions";
import { AiMark, GoalBadge } from "@/components/conversation-badges";
import { FormMessage, primaryButtonClass, secondaryButtonClass } from "@/components/form-field";
import { formatDuration, formatMinutes } from "@/lib/conversation-format";
import type { Conversation, ConversationDetail, ConversationMessage } from "@/lib/conversations";
import { formatDateTime } from "@/lib/datetime";

/** Matches the API's `educare.conversation.min-message-interval`; only a hint, the API enforces it. */
const SEND_INTERVAL_MS = 3_000;
/** Matches the API's `educare.conversation.max-gap`: waiting longer than this does not count. */
const MAX_GAP_SECONDS = 120;
const MAX_LENGTH = 2000;

type Props = {
  initial: ConversationDetail;
  /** The student who owns it can write, translate, end and share; staff only read. */
  owner: boolean;
  /** The conversation is in the translation language (no "Traduzir"). */
  inTranslationLanguage: boolean;
  timeZone: string;
};

/**
 * The chat with the AI. Messages are kept in state: a sent message shows at once with a typing indicator and is
 * rolled back (its text back in the box) if the API refuses it. Progress comes from the API on every reply; in
 * between, the time advances as an estimate capped like the API does.
 */
export function ConversationChat({ initial, owner, inTranslationLanguage, timeZone }: Props) {
  const router = useRouter();
  const [conversation, setConversation] = useState<Conversation>(initial.conversation);
  const [messages, setMessages] = useState<ConversationMessage[]>(initial.messages);
  const [text, setText] = useState("");
  const [error, setError] = useState<string>();
  const [goalJustReached, setGoalJustReached] = useState(false);
  const [coolingDown, setCoolingDown] = useState(false);
  const [sending, startSending] = useTransition();
  const endRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const open = conversation.status === "OPEN";
  const canWrite = owner && open;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, sending]);

  useEffect(() => {
    if (!coolingDown) return;
    const timer = setTimeout(() => setCoolingDown(false), SEND_INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [coolingDown]);

  function send() {
    const content = text.trim();
    if (!content || sending || coolingDown || !canWrite) return;
    const pendingId = -Date.now();
    setMessages((list) => [
      ...list,
      { id: pendingId, position: list.length, author: "STUDENT", content, translation: null, createdAt: new Date().toISOString() },
    ]);
    setText("");
    setError(undefined);
    startSending(async () => {
      const result = await sendMessageAction(conversation.id, content);
      if (result.data) {
        const { message, reply, conversation: updated } = result.data;
        setMessages((list) => [...list.filter((m) => m.id !== pendingId), message, reply]);
        if (updated.completed && !conversation.completed) setGoalJustReached(true);
        setConversation(updated);
        setCoolingDown(true);
      } else {
        setMessages((list) => list.filter((m) => m.id !== pendingId));
        setText(content);
        setError(result.message);
        if (result.ended) router.refresh();
      }
      boxRef.current?.focus();
    });
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send();
    }
  }

  const lastStudentAt = [...messages].reverse().find((m) => m.author === "STUDENT" && m.id > 0)?.createdAt ?? conversation.startedAt;

  return (
    <div className="flex flex-col gap-4">
      {open ? (
        <Progress conversation={conversation} lastStudentAt={lastStudentAt} />
      ) : (
        <EndedSummary conversation={conversation} timeZone={timeZone} />
      )}
      {goalJustReached && open && (
        <p role="status" className="rounded-md bg-green-50 px-3 py-2 text-sm font-bold text-green-800 dark:bg-green-950 dark:text-green-300">
          Meta cumprida! Você pode continuar ou encerrar.
        </p>
      )}

      <ol aria-label="Mensagens" aria-live="polite" className="flex flex-col gap-3">
        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            conversationId={conversation.id}
            canTranslate={owner && !inTranslationLanguage && message.author === "AI" && message.id > 0}
          />
        ))}
        {sending && (
          <li className="self-start rounded-2xl rounded-bl-sm bg-ink-100 px-4 py-2 text-sm text-ink-500 italic dark:bg-ink-800">digitando…</li>
        )}
      </ol>
      <div ref={endRef} />

      {canWrite && (
        <div className="sticky bottom-0 flex flex-col gap-2 border-t border-ink-200 bg-(--background) pt-3 pb-4 dark:border-ink-800">
          <FormMessage message={error} />
          <form
            onSubmit={(event) => {
              event.preventDefault();
              send();
            }}
            className="flex items-end gap-2"
          >
            <label className="sr-only" htmlFor="conversation-message">
              Sua mensagem
            </label>
            <textarea
              id="conversation-message"
              ref={boxRef}
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={onKeyDown}
              maxLength={MAX_LENGTH}
              rows={2}
              autoFocus
              placeholder="Escreva sua mensagem… (Enter envia, Shift+Enter quebra a linha)"
              className="min-h-12 flex-1 resize-y rounded-md border border-ink-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200 dark:border-ink-700 dark:bg-ink-900"
            />
            <button type="submit" disabled={!text.trim() || sending || coolingDown} className={primaryButtonClass}>
              Enviar
            </button>
          </form>
          <div className="flex items-center justify-between gap-4 text-xs text-ink-500">
            <span>{coolingDown ? "Espere um instante para enviar de novo." : " "}</span>
            {text.length > MAX_LENGTH - 200 && (
              <span>
                {text.length}/{MAX_LENGTH}
              </span>
            )}
          </div>
          <EndButton conversation={conversation} onEnded={(c) => setConversation(c)} disabled={sending} />
        </div>
      )}

      {owner && !open && <ShareControl conversation={conversation} timeZone={timeZone} />}
    </div>
  );
}

/** Conversation time and messages towards the goal; the time ticks between messages, never past the API's cap. */
function Progress({ conversation, lastStudentAt }: { conversation: Conversation; lastStudentAt: string }) {
  const [now, setNow] = useState<number | null>(null);

  // Starts null so the server render and hydration agree; the first tick comes a second later.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(timer);
  }, []);

  const waited = now === null ? 0 : Math.min(MAX_GAP_SECONDS, Math.max(0, (now - Date.parse(lastStudentAt)) / 1000));
  const seconds = conversation.durationSeconds + waited;
  const timeShare = Math.min(1, seconds / conversation.minimumSeconds);
  const messageShare = Math.min(1, conversation.studentMessageCount / conversation.minimumMessages);
  const done = conversation.completed;

  return (
    <section aria-label="Progresso da meta" className="flex flex-col gap-2 rounded-lg border border-ink-200 p-4 dark:border-ink-800">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span className="font-bold">{done ? "Meta cumprida" : `Meta: ${formatMinutes(conversation.minimumSeconds)} e ${conversation.minimumMessages} mensagens`}</span>
        <span className="text-ink-600 tabular-nums dark:text-ink-400">
          {formatDuration(seconds)} de {formatDuration(conversation.minimumSeconds)} · {conversation.studentMessageCount} de {conversation.minimumMessages}{" "}
          mensagens
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Tempo de conversa"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(Math.min(timeShare, messageShare) * 100)}
        className="h-2 overflow-hidden rounded-full bg-ink-100 dark:bg-ink-800"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-700 ${done ? "bg-green-600" : "bg-brand-600"}`}
          style={{ width: `${(done ? 1 : Math.min(timeShare, messageShare)) * 100}%` }}
        />
      </div>
      <p className="text-xs text-ink-500">
        O tempo conta enquanto vocês conversam: cada intervalo entre suas mensagens vale no máximo {MAX_GAP_SECONDS / 60} minutos. A IA só conversa
        sobre o tema; não faz redações, exercícios nem traduz textos.
      </p>
    </section>
  );
}

function EndedSummary({ conversation, timeZone }: { conversation: Conversation; timeZone: string }) {
  return (
    <section aria-label="Resumo" className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-ink-200 p-4 text-sm dark:border-ink-800">
      <span className="font-bold">Conversa encerrada</span>
      {conversation.endedAt && <span className="text-ink-600 dark:text-ink-400">{formatDateTime(conversation.endedAt, timeZone)}</span>}
      <span className="text-ink-600 tabular-nums dark:text-ink-400">
        {formatDuration(conversation.durationSeconds)} de conversa · {conversation.studentMessageCount}{" "}
        {conversation.studentMessageCount === 1 ? "mensagem sua" : "mensagens suas"}
      </span>
      <GoalBadge completed={conversation.completed} />
    </section>
  );
}

/** One message as plain text (never HTML or Markdown), with the AI's translation when there is one. */
function MessageBubble({ message, conversationId, canTranslate }: { message: ConversationMessage; conversationId: number; canTranslate: boolean }) {
  const [translation, setTranslation] = useState(message.translation);
  const [shown, setShown] = useState(message.translation !== null);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const mine = message.author === "STUDENT";

  function translate() {
    if (translation) {
      setShown((s) => !s);
      return;
    }
    setError(undefined);
    startTransition(async () => {
      const result = await translateAction(conversationId, message.id);
      if (result.data) {
        setTranslation(result.data);
        setShown(true);
      } else setError(result.message);
    });
  }

  return (
    <li className={`flex max-w-[85%] flex-col gap-1 ${mine ? "items-end self-end" : "items-start self-start"}`}>
      {mine ? <span className="sr-only">Você:</span> : <AiMark />}
      <p
        className={`rounded-2xl px-4 py-2 text-sm break-words whitespace-pre-wrap ${
          mine ? "rounded-br-sm bg-brand-600 text-white" : "rounded-bl-sm bg-ink-100 text-ink-900 dark:bg-ink-800 dark:text-ink-100"
        } ${message.id < 0 ? "opacity-70" : ""}`}
      >
        {message.content}
      </p>
      {translation && (shown || !canTranslate) && (
        <p lang="pt-BR" className="rounded-xl border border-ink-200 px-3 py-1.5 text-sm break-words whitespace-pre-wrap text-ink-700 dark:border-ink-800 dark:text-ink-300">
          {translation}
        </p>
      )}
      {canTranslate && (
        <button type="button" onClick={translate} disabled={pending} className="text-xs font-bold text-brand-700 hover:underline disabled:opacity-50 dark:text-brand-300">
          {pending ? "Traduzindo…" : !translation ? "Traduzir" : shown ? "Ocultar tradução" : "Ver tradução"}
        </button>
      )}
      {error && <span className="text-xs text-pen">{error}</span>}
    </li>
  );
}

/** Ends the conversation; before the goal, asks in the page first. */
function EndButton({ conversation, onEnded, disabled }: { conversation: Conversation; onEnded: (c: Conversation) => void; disabled: boolean }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function end() {
    if (!conversation.completed && !confirming) {
      setConfirming(true);
      return;
    }
    startTransition(async () => {
      const result = await endConversationAction(conversation.id);
      if (result.data) onEnded(result.data);
      else {
        setError(result.message);
        if (result.ended) router.refresh();
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      {confirming ? (
        <>
          <span>A meta ainda não foi cumprida e esta conversa não vai contar. Encerrar mesmo assim?</span>
          <button type="button" onClick={end} disabled={pending || disabled} className={secondaryButtonClass}>
            Encerrar
          </button>
          <button type="button" onClick={() => setConfirming(false)} className="text-xs font-bold hover:underline">
            Continuar conversando
          </button>
        </>
      ) : (
        <button type="button" onClick={end} disabled={pending || disabled} className="text-xs font-bold text-ink-600 hover:underline disabled:opacity-50 dark:text-ink-400">
          Encerrar conversa
        </button>
      )}
      {error && <span className="text-xs text-pen">{error}</span>}
    </div>
  );
}

function ShareControl({ conversation, timeZone }: { conversation: Conversation; timeZone: string }) {
  const [error, setError] = useState<string>();
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  function toggle(share: boolean) {
    // Unsharing cancels a pending review request: say so first.
    if (!share && conversation.reviewStatus === "REQUESTED" && !confirming) {
      setConfirming(true);
      return;
    }
    setConfirming(false);
    setError(undefined);
    startTransition(async () => {
      const result = await shareAction(conversation.id, share);
      if (result.message) setError(result.message);
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      {conversation.shared ? (
        <>
          <span>
            Compartilhada com o professor
            {conversation.sharedAt && ` em ${formatDateTime(conversation.sharedAt, timeZone)}`}.
          </span>
          {confirming ? (
            <>
              <span className="font-bold">Seu pedido de revisão será cancelado. Parar de compartilhar mesmo assim?</span>
              <button type="button" onClick={() => toggle(false)} disabled={pending} className={secondaryButtonClass}>
                Parar de compartilhar
              </button>
              <button type="button" onClick={() => setConfirming(false)} className="text-xs font-bold hover:underline">
                Manter
              </button>
            </>
          ) : (
            <button type="button" onClick={() => toggle(false)} disabled={pending} className="text-xs font-bold text-ink-600 hover:underline disabled:opacity-50 dark:text-ink-400">
              Parar de compartilhar
            </button>
          )}
        </>
      ) : (
        <button type="button" onClick={() => toggle(true)} disabled={pending} className={primaryButtonClass}>
          Compartilhar com o professor
        </button>
      )}
      <FormMessage message={error} />
    </div>
  );
}
