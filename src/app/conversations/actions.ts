"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import {
  createConversationTopic,
  deleteConversationTopic,
  updateConversationTopic,
  type ConversationTopic,
} from "@/lib/conversation-topics";
import {
  addVocabularyCards,
  cancelReviewRequest,
  conversationErrorMessage,
  endConversation,
  requestFeedback,
  requestReview,
  saveReview,
  sendMessage,
  shareConversation,
  startConversation,
  translateMessage,
  unshareConversation,
  type AiFeedbackVerdict,
  type Conversation,
  type ConversationFeedback,
  type SendResult,
} from "@/lib/conversations";

/** Either the data or a message for the student; `ended` when the conversation is no longer open. */
type Result<T> = { data: T; message?: undefined } | { data?: undefined; message: string; ended?: boolean };

function failure(error: unknown) {
  const ended = error instanceof ApiError && error.status === 409 && /has ended/.test(error.message);
  return { message: conversationErrorMessage(error), ended };
}

export type StartFormState = {
  message?: string;
  errors?: Record<string, string>;
  values?: { language: string; levelId: string; topic: string; customTopic: string };
};

/** `topic` is a suggested topic's id or `custom`, with the title in `customTopic`. */
export async function startConversationAction(_prev: StartFormState, formData: FormData): Promise<StartFormState> {
  await requireUser(["STUDENT"]);
  const values = {
    language: String(formData.get("language") ?? ""),
    levelId: String(formData.get("levelId") ?? ""),
    topic: String(formData.get("topic") ?? ""),
    customTopic: String(formData.get("customTopic") ?? "").trim(),
  };
  const errors: Record<string, string> = {};
  if (!values.language) errors.language = "Escolha o idioma";
  const custom = values.topic === "custom";
  if (!values.topic || (custom && !values.customTopic)) errors.topic = "Escolha um tema";
  if (custom && values.customTopic.length > 200) errors.topic = "Escreva um tema de até 200 caracteres";
  if (Object.keys(errors).length > 0) return { errors, values };

  let id: number;
  try {
    const started = await startConversation({
      language: values.language,
      topicId: custom ? null : Number(values.topic),
      customTopic: custom ? values.customTopic : null,
      levelId: values.levelId ? Number(values.levelId) : null,
    });
    id = started.conversation.id;
  } catch (error) {
    return { message: conversationErrorMessage(error), values };
  }
  revalidatePath("/conversations");
  redirect(`/conversations/${id}`);
}

export async function sendMessageAction(id: number, content: string): Promise<Result<SendResult>> {
  await requireUser(["STUDENT"]);
  if (!content.trim()) return { message: "Escreva uma mensagem." };
  try {
    return { data: await sendMessage(id, content) };
  } catch (error) {
    return failure(error);
  }
}

export async function translateAction(id: number, messageId: number): Promise<Result<string>> {
  await requireUser(["STUDENT"]);
  try {
    return { data: (await translateMessage(id, messageId)).translation };
  } catch (error) {
    return failure(error);
  }
}

export async function endConversationAction(id: number): Promise<Result<Conversation>> {
  await requireUser(["STUDENT"]);
  try {
    const conversation = await endConversation(id);
    revalidatePath("/conversations");
    return { data: conversation };
  } catch (error) {
    return failure(error);
  }
}

/** Shares or stops sharing an ended conversation with the teacher. */
export async function shareAction(id: number, share: boolean): Promise<Result<true>> {
  await requireUser(["STUDENT"]);
  try {
    await (share ? shareConversation(id) : unshareConversation(id));
    revalidatePath("/conversations");
    revalidatePath(`/conversations/${id}`);
    return { data: true };
  } catch (error) {
    return failure(error);
  }
}

function refreshConversation(id: number) {
  revalidatePath("/conversations");
  revalidatePath(`/conversations/${id}`);
}

/** Generates the AI feedback once; afterwards the API returns the stored one. */
export async function requestFeedbackAction(id: number): Promise<Result<ConversationFeedback>> {
  await requireUser(["STUDENT"]);
  try {
    const feedback = await requestFeedback(id);
    refreshConversation(id);
    return { data: feedback };
  } catch (error) {
    if (error instanceof ApiError && error.status === 503) return { message: "A IA não está disponível agora; tente de novo em instantes." };
    return failure(error);
  }
}

/** Turns suggested words into the student's flashcards (marked as AI); returns the added and skipped fronts. */
export async function addVocabularyCardsAction(id: number, items: number[]): Promise<Result<{ added: string[]; skipped: string[] }>> {
  await requireUser(["STUDENT", "TEACHER"]);
  try {
    const result = await addVocabularyCards(id, items);
    refreshConversation(id);
    revalidatePath("/flashcards");
    revalidatePath("/students/[id]/flashcards", "page");
    return { data: { added: result.added.map((c) => c.front), skipped: result.skipped } };
  } catch (error) {
    if (error instanceof ApiError && error.status === 409 && /at most/.test(error.message)) {
      return { message: "O aluno chegou ao limite de flashcards. Exclua alguns antes de adicionar mais." };
    }
    return failure(error);
  }
}

/** Shares the conversation and asks the teacher for a review. */
export async function requestReviewAction(id: number): Promise<Result<true>> {
  await requireUser(["STUDENT"]);
  try {
    await requestReview(id);
    refreshConversation(id);
    return { data: true };
  } catch (error) {
    return failure(error);
  }
}

export async function cancelReviewAction(id: number): Promise<Result<true>> {
  await requireUser(["STUDENT"]);
  try {
    await cancelReviewRequest(id);
    refreshConversation(id);
    return { data: true };
  } catch (error) {
    return failure(error);
  }
}

export type ReviewFormState = {
  message?: string;
  errors?: Record<string, string>;
  saved?: boolean;
  values?: { comment: string; verdict: string; notes: string };
};

const VERDICTS: AiFeedbackVerdict[] = ["CORRECT", "HAS_ISSUES"];

/** The teacher's review. `hasFeedback` says whether the verdict on the AI feedback is asked for. */
export async function saveReviewAction(id: number, hasFeedback: boolean, _prev: ReviewFormState, formData: FormData): Promise<ReviewFormState> {
  await requireUser(["TEACHER"]);
  const values = {
    comment: String(formData.get("comment") ?? "").trim(),
    verdict: String(formData.get("verdict") ?? ""),
    notes: String(formData.get("notes") ?? "").trim(),
  };
  const errors: Record<string, string> = {};
  if (!values.comment) errors.comment = "Escreva um comentário para o aluno";
  else if (values.comment.length > 4000) errors.comment = "Use até 4000 caracteres";
  const verdict = VERDICTS.find((v) => v === values.verdict) ?? null;
  if (hasFeedback && !verdict) errors.aiFeedbackVerdict = "Diga se o feedback da IA está correto";
  if (verdict === "HAS_ISSUES" && !values.notes) errors.aiFeedbackNotes = "Conte o que a IA errou";
  else if (values.notes.length > 2000) errors.aiFeedbackNotes = "Use até 2000 caracteres";
  if (Object.keys(errors).length > 0) return { errors, values };

  try {
    await saveReview(id, {
      comment: values.comment,
      aiFeedbackVerdict: hasFeedback ? verdict : null,
      aiFeedbackNotes: hasFeedback && verdict === "HAS_ISSUES" ? values.notes : null,
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 400) return { message: error.message, errors: error.problem.errors, values };
    return { message: conversationErrorMessage(error), values };
  }
  refreshConversation(id);
  return { saved: true, values };
}

export type TopicResult = { message?: string; errors?: Record<string, string>; topic?: ConversationTopic };

function topicErrors(title: string, description: string): Record<string, string> | null {
  const errors: Record<string, string> = {};
  if (!title) errors.title = "Informe o título";
  else if (title.length > 100) errors.title = "Use até 100 caracteres";
  if (description.length > 500) errors.description = "Use até 500 caracteres";
  return Object.keys(errors).length > 0 ? errors : null;
}

function topicError(error: unknown): TopicResult {
  if (error instanceof ApiError && error.status === 409) return { errors: { title: "Você já tem um tema com esse título" } };
  if (error instanceof ApiError) return { message: error.message, errors: error.problem.errors };
  return { message: error instanceof Error ? error.message : "Erro inesperado" };
}

export async function saveTopicAction(id: number | null, title: string, description: string): Promise<TopicResult> {
  await requireUser(["TEACHER"]);
  const data = { title: title.trim(), description: description.trim() || null };
  const errors = topicErrors(data.title, data.description ?? "");
  if (errors) return { errors };
  try {
    const topic = id === null ? await createConversationTopic(data) : await updateConversationTopic(id, data);
    revalidatePath("/conversations/topics");
    return { topic };
  } catch (error) {
    return topicError(error);
  }
}

export async function deleteTopicAction(id: number): Promise<TopicResult> {
  await requireUser(["TEACHER"]);
  try {
    await deleteConversationTopic(id);
  } catch (error) {
    return topicError(error);
  }
  revalidatePath("/conversations/topics");
  return {};
}
