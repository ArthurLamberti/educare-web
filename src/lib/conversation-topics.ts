import "server-only";

import { apiFetch } from "./api";

/** A suggested topic: the platform's (read only) or the teacher's own. */
export type ConversationTopic = {
  id: number;
  title: string;
  description: string | null;
  source: "PLATFORM" | "TEACHER";
};

export type ConversationTopicRequest = { title: string; description: string | null };

/** Platform topics first, then the teacher's (for a student, their teacher's), by title. */
export function listConversationTopics(): Promise<ConversationTopic[]> {
  return apiFetch("/api/conversation-topics");
}

/** Titles are unique per teacher ignoring case (409 otherwise); at most 100 topics. */
export function createConversationTopic(data: ConversationTopicRequest): Promise<ConversationTopic> {
  return apiFetch("/api/conversation-topics", { method: "POST", body: JSON.stringify(data) });
}

export function updateConversationTopic(id: number, data: ConversationTopicRequest): Promise<ConversationTopic> {
  return apiFetch(`/api/conversation-topics/${id}`, { method: "PUT", body: JSON.stringify(data) });
}

/** Past conversations keep their copy of the topic. */
export function deleteConversationTopic(id: number): Promise<void> {
  return apiFetch(`/api/conversation-topics/${id}`, { method: "DELETE" });
}
