import type { Metadata } from "next";
import Link from "next/link";

import { ConversationStartForm } from "@/components/conversation-start-form";
import { requireUser } from "@/lib/auth";
import { listConversationTopics } from "@/lib/conversation-topics";
import { getConversationQuota, listConversationLanguages, listConversations } from "@/lib/conversations";
import { getLevels } from "@/lib/levels";

export const metadata: Metadata = { title: "Nova conversa" };

/** Choose a language, a level and a topic, then start talking with the AI. */
export default async function NewConversationPage() {
  await requireUser(["STUDENT"]);
  const [languages, levels, topics, quota, latest] = await Promise.all([
    listConversationLanguages(),
    getLevels(),
    listConversationTopics(),
    getConversationQuota(),
    listConversations(0, 1),
  ]);
  const hasOpen = latest.content[0]?.status === "OPEN";

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <Link href="/conversations" className="text-sm text-ink-500 hover:underline">← Conversação</Link>
        <h1 className="text-2xl font-bold">Nova conversa</h1>
        <p className="max-w-prose text-sm text-ink-600 dark:text-ink-400">
          Converse por escrito com a IA sobre um tema. A meta é chegar a 7 minutos de conversa e 6 mensagens suas.
        </p>
      </div>
      {quota.remaining === 0 ? (
        <p role="status" className="max-w-prose rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          Você já usou as conversas de hoje. Amanhã tem mais; se quiser conversar mais vezes, fale com seu professor.
        </p>
      ) : (
        <ConversationStartForm languages={languages} levels={levels} topics={topics} hasOpen={hasOpen} />
      )}
    </section>
  );
}
