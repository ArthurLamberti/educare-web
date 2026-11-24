import type { Metadata } from "next";
import Link from "next/link";

import { ConversationTopicManager } from "@/components/conversation-topic-manager";
import { requireUser } from "@/lib/auth";
import { listConversationTopics } from "@/lib/conversation-topics";

export const metadata: Metadata = { title: "Temas de conversa" };

/** The teacher's own suggested topics, next to the platform's. */
export default async function ConversationTopicsPage() {
  await requireUser(["TEACHER"]);
  const topics = await listConversationTopics();
  const own = topics.filter((t) => t.source === "TEACHER");
  const platform = topics.filter((t) => t.source === "PLATFORM");

  return (
    <section className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold">Temas de conversa</h1>
          <p className="max-w-prose text-sm text-ink-600 dark:text-ink-400">
            Seus alunos escolhem um tema para conversar com a IA. Eles veem os seus temas e as sugestões da plataforma, e também podem
            escrever um tema próprio.
          </p>
        </div>
        <Link href="/conversations" className="text-sm font-bold text-brand-600 hover:underline">
          Conversas compartilhadas
        </Link>
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-lg">Seus temas</h2>
        <ConversationTopicManager topics={own} />
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-lg">Sugestões da plataforma</h2>
        <ul className="grid max-w-2xl gap-2 sm:grid-cols-2">
          {platform.map((t) => (
            <li key={t.id} className="flex flex-col rounded-md border border-ink-200 px-3 py-2 text-sm dark:border-ink-800">
              <span className="font-bold">{t.title}</span>
              {t.description && <span className="text-xs text-ink-500">{t.description}</span>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
