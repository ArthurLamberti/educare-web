import "server-only";

import { ApiError, apiFetch, normalizePage, type Page } from "./api";

export type ConversationStatus = "OPEN" | "ENDED";
export type ConversationTopicSource = "PLATFORM" | "TEACHER" | "CUSTOM";
export type MessageAuthor = "STUDENT" | "AI";

/** A conversation without its messages, with its progress towards the goal. */
export type Conversation = {
  id: number;
  topic: string;
  topicDescription: string | null;
  topicSource: ConversationTopicSource;
  topicId: number | null;
  /** Code from `listConversationLanguages`, e.g. `en`. */
  language: string;
  level: { id: number; code: string; name: string } | null;
  status: ConversationStatus;
  /** ISO instants */
  startedAt: string;
  endedAt: string | null;
  /** Conversation time so far: each interval between the student's messages counts up to 2 minutes. */
  durationSeconds: number;
  minimumSeconds: number;
  studentMessageCount: number;
  minimumMessages: number;
  completed: boolean;
  completedAt: string | null;
  messageCount: number;
  shared: boolean;
  sharedAt: string | null;
  studentId: number;
  studentName: string;
};

export type ConversationMessage = {
  id: number;
  position: number;
  author: MessageAuthor;
  content: string;
  /** Portuguese version of an AI message, once the student asked for it. */
  translation: string | null;
  createdAt: string;
};

export type ConversationDetail = { conversation: Conversation; messages: ConversationMessage[] };

export type SendResult = { message: ConversationMessage; reply: ConversationMessage; conversation: Conversation };

export type ConversationQuota = { limit: number; usedToday: number; remaining: number };

export type ConversationLanguage = { code: string; name: string };

/** Exactly one of `topicId` and `customTopic`. */
export type StartConversationRequest = {
  language: string;
  topicId: number | null;
  customTopic: string | null;
  levelId: number | null;
};

/** The language the API translates into; a conversation in it has no translation button. */
export const TRANSLATION_LANGUAGE = "pt";

/**
 * Students get their own conversations; teachers and admins only the shared ones (optionally one student's).
 * Newest first.
 */
export async function listConversations(page = 0, size = 20, studentId?: number): Promise<Page<Conversation>> {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  if (studentId) params.set("studentId", String(studentId));
  return normalizePage(await apiFetch(`/api/conversations?${params}`));
}

export function getConversation(id: number): Promise<ConversationDetail> {
  return apiFetch(`/api/conversations/${id}`);
}

/** How many conversations the student can still start today (in the school's time zone). */
export function getConversationQuota(): Promise<ConversationQuota> {
  return apiFetch("/api/conversations/quota");
}

export function listConversationLanguages(): Promise<ConversationLanguage[]> {
  return apiFetch("/api/conversation-languages");
}

/** Starts a conversation with the AI's first message; ends any open one. */
export function startConversation(data: StartConversationRequest): Promise<ConversationDetail> {
  return apiFetch("/api/conversations", { method: "POST", body: JSON.stringify(data) });
}

/** Saves the student's message and the AI's reply. */
export function sendMessage(id: number, content: string): Promise<SendResult> {
  return apiFetch(`/api/conversations/${id}/messages`, { method: "POST", body: JSON.stringify({ content }) });
}

/** Portuguese version of an AI message, stored on first request. */
export function translateMessage(id: number, messageId: number): Promise<{ messageId: number; translation: string }> {
  return apiFetch(`/api/conversations/${id}/messages/${messageId}/translation`, { method: "POST" });
}

export function endConversation(id: number): Promise<Conversation> {
  return apiFetch(`/api/conversations/${id}/end`, { method: "POST" });
}

/** Only ended conversations can be shared. */
export function shareConversation(id: number): Promise<void> {
  return apiFetch(`/api/conversations/${id}/share`, { method: "PUT" });
}

export function unshareConversation(id: number): Promise<void> {
  return apiFetch(`/api/conversations/${id}/share`, { method: "DELETE" });
}

/** The API's conversation errors in plain words for the student. */
export function conversationErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return error instanceof Error ? error.message : "Algo deu errado. Tente de novo.";
  switch (error.status) {
    case 429:
      return error.problem.code === "CONVERSATION_LIMIT_REACHED"
        ? "Você já usou as conversas de hoje. Amanhã tem mais; se quiser conversar mais vezes, fale com seu professor."
        : "Espere um instante antes de enviar de novo.";
    case 503:
      return "O parceiro de conversa está indisponível agora. Tente de novo em alguns minutos.";
    case 409:
      return conflictMessage(error.message);
    case 404:
      return "Conversa não encontrada.";
    default:
      return error.message;
  }
}

function conflictMessage(detail: string) {
  if (detail.includes("reached")) return "Esta conversa chegou ao limite de mensagens e foi encerrada.";
  if (detail.includes("has ended")) return "Esta conversa já foi encerrada.";
  if (detail.includes("before sharing")) return "Encerre a conversa antes de compartilhar.";
  if (detail.includes("translation language")) return "Esta conversa já está em português.";
  return detail;
}
