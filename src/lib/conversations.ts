import "server-only";

import { ApiError, apiFetch, normalizePage, type Page } from "./api";

export type ConversationStatus = "OPEN" | "ENDED";
export type ConversationTopicSource = "PLATFORM" | "TEACHER" | "CUSTOM";
export type MessageAuthor = "STUDENT" | "AI";
export type ReviewStatus = "NONE" | "REQUESTED" | "REVIEWED";
export type AiFeedbackVerdict = "CORRECT" | "HAS_ISSUES";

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
  hasFeedback: boolean;
  /** Messages of the student an ended conversation needs for AI feedback. */
  minimumFeedbackMessages: number;
  reviewStatus: ReviewStatus;
  reviewRequestedAt: string | null;
};

/** The AI's feedback on an ended conversation, in Portuguese; generated once and stored by the API. */
export type ConversationFeedback = {
  strengths: string[];
  mistakes: { original: string; correction: string; explanation: string }[];
  /** `inFlashcards`: the student already has a card with this front. */
  vocabulary: { term: string; meaning: string; example: string; inFlashcards: boolean }[];
  tip: string;
  /** CEFR code, or null when the student wrote too little. */
  estimatedLevel: string | null;
  generatedBy: "AI";
  model: string;
  createdAt: string;
};

/** The human review: requested by the student; the rest is filled once the teacher writes it. */
export type ConversationReview = {
  status: ReviewStatus;
  requestedAt: string | null;
  comment: string | null;
  aiFeedbackVerdict: AiFeedbackVerdict | null;
  aiFeedbackNotes: string | null;
  reviewerName: string | null;
  reviewedAt: string | null;
  updatedAt: string | null;
};

export type ReviewRequest = { comment: string; aiFeedbackVerdict: AiFeedbackVerdict | null; aiFeedbackNotes: string | null };

export type ConversationMessage = {
  id: number;
  position: number;
  author: MessageAuthor;
  content: string;
  /** Portuguese version of an AI message, once the student asked for it. */
  translation: string | null;
  createdAt: string;
};

export type ConversationDetail = {
  conversation: Conversation;
  messages: ConversationMessage[];
  feedback: ConversationFeedback | null;
  review: ConversationReview | null;
};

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
 * Newest first; with `review: "REQUESTED"`, oldest request first.
 */
export async function listConversations(page = 0, size = 20, studentId?: number, review?: ReviewStatus): Promise<Page<Conversation>> {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  if (studentId) params.set("studentId", String(studentId));
  if (review) params.set("review", review);
  return normalizePage(await apiFetch(`/api/conversations?${params}`));
}

/** Conversations of the teacher's students waiting for their review. */
export async function countPendingReviews(): Promise<number> {
  return (await listConversations(0, 1, undefined, "REQUESTED")).totalElements;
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

/** The AI's feedback on an ended conversation: generated on the first request, then read from storage. */
export function requestFeedback(id: number): Promise<ConversationFeedback> {
  return apiFetch(`/api/conversations/${id}/feedback`, { method: "POST" });
}

/** The feedback's suggested words at `items` (positions) become the student's flashcards, marked as AI. */
export function addVocabularyCards(id: number, items: number[]): Promise<{ added: { id: number; front: string }[]; skipped: string[] }> {
  return apiFetch(`/api/conversations/${id}/feedback/vocabulary/cards`, { method: "POST", body: JSON.stringify({ items }) });
}

/** Shares the conversation and asks the teacher to review it. */
export function requestReview(id: number): Promise<ConversationDetail> {
  return apiFetch(`/api/conversations/${id}/review-request`, { method: "POST" });
}

export function cancelReviewRequest(id: number): Promise<void> {
  return apiFetch(`/api/conversations/${id}/review-request`, { method: "DELETE" });
}

/** The teacher's review; sending it again replaces it. */
export function saveReview(id: number, data: ReviewRequest): Promise<ConversationDetail> {
  return apiFetch(`/api/conversations/${id}/review`, { method: "PUT", body: JSON.stringify(data) });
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
  if (detail.includes("no feedback")) return "Gere o feedback antes.";
  if (detail.includes("already been reviewed")) return "Esta conversa já foi revisada.";
  if (detail.includes("messages of yours")) return "Converse um pouco mais para receber feedback.";
  if (detail.includes("before asking")) return "Encerre a conversa antes.";
  if (detail.includes("not asked for a review")) return "O aluno não pediu revisão desta conversa.";
  return detail;
}
