import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AiMark } from "@/components/conversation-badges";
import { ConversationChat } from "@/components/conversation-chat";
import { ConversationFeedback } from "@/components/conversation-feedback";
import { ConversationReview } from "@/components/conversation-review";
import { LevelBadge } from "@/components/level-badge";
import { ApiError } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getConversation, listConversationLanguages, TRANSLATION_LANGUAGE } from "@/lib/conversations";
import { formatDateTime } from "@/lib/datetime";

export const metadata: Metadata = { title: "Conversa" };

/** The chat for the student who owns it; read only for staff on a shared conversation. */
export default async function ConversationPage({ params }: PageProps<"/conversations/[id]">) {
  const user = await requireUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();

  const [detail, languages] = await Promise.all([
    getConversation(id).catch((error) => {
      if (error instanceof ApiError && error.status === 404) notFound();
      throw error;
    }),
    listConversationLanguages(),
  ]);
  const { conversation } = detail;
  const owner = user.role === "STUDENT";
  const language = languages.find((l) => l.code === conversation.language)?.name ?? conversation.language;
  const back = owner ? "/conversations" : `/conversations?studentId=${conversation.studentId}`;

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <div className="flex flex-col gap-1">
        <Link href={back} className="text-sm text-ink-500 hover:underline">
          ← {owner ? "Conversação" : `Conversas de ${conversation.studentName}`}
        </Link>
        <h1 className="text-2xl font-bold">{conversation.topic}</h1>
        {conversation.topicDescription && <p className="text-sm text-ink-600 dark:text-ink-400">{conversation.topicDescription}</p>}
        <span className="flex flex-wrap items-center gap-2 text-xs text-ink-500">
          {!owner && <span className="font-bold">{conversation.studentName} ·</span>}
          {language}
          {conversation.level && <LevelBadge level={conversation.level} />}
          <span>· começou {formatDateTime(conversation.startedAt, user.tenant.timeZone)}</span>
        </span>
        <p className="mt-1 flex items-center gap-2 text-sm text-ink-600 dark:text-ink-400">
          <AiMark />
          {owner ? "Você está conversando com uma IA, não com uma pessoa." : `Conversa de ${conversation.studentName} com uma IA.`}
        </p>
      </div>
      <ConversationChat
        key={`${conversation.status}-${conversation.shared}-${conversation.reviewStatus}`}
        initial={detail}
        owner={owner}
        inTranslationLanguage={conversation.language === TRANSLATION_LANGUAGE}
        timeZone={user.tenant.timeZone}
      />
      {conversation.status === "ENDED" && (
        <>
          <ConversationFeedback key={`feedback-${conversation.hasFeedback}`} conversation={conversation} feedback={detail.feedback} owner={owner} canAddCards={owner || user.role === "TEACHER"} />
          <ConversationReview
            key={`review-${conversation.reviewStatus}-${detail.review?.updatedAt}`}
            conversation={conversation}
            review={detail.review}
            hasFeedback={detail.feedback !== null}
            role={user.role}
            timeZone={user.tenant.timeZone}
          />
        </>
      )}
    </section>
  );
}
