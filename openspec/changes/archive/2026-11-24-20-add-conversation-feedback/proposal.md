# Proposal: Feedback on conversations, by the AI and by the teacher (pages)

## Why
educare-api change 20 adds AI feedback on ended conversations, stored once, and a human review by the teacher on
request. The web app needs the pages for it. It must also make clear, everywhere in the flow, that the chat
partner and the feedback are an AI and can be wrong, and that a human review is available.

## What Changes
- **AI labels across the flow.**
  - The chat header says the conversation partner is an AI.
  - Every AI message has an "IA" mark.
  - The start form says the student will talk with an AI.
  - The AI feedback is titled "Feedback gerado por IA", with the model that wrote it and a short note that it
    can contain mistakes, followed by "Pedir revisão do professor".
- **AI feedback on the ended conversation's page.**
  - "Gerar feedback com IA" appears when the conversation has enough messages from the student; otherwise the
    page says why there is none.
  - While the AI writes, the page shows a waiting state.
  - The feedback is then rendered from its structure: what went well, mistakes (original → correction, with
    the explanation), vocabulary, a tip, and the estimated level marked as an AI estimate.
  - It stays on the page from then on and is never requested again.
  - Teachers and admins see it on shared conversations.
- **Human review request.**
  - "Pedir revisão do professor" asks for confirmation in the page, saying the conversation will be shared with
    the teacher, then shows "Revisão pedida em {date}" with "Cancelar pedido".
  - Stopping sharing while a review is pending warns that the request will be cancelled.
- **The teacher's review.**
  - On a conversation with a requested review, the teacher sees a form: "Sobre o feedback da IA" (Correto / Tem
    problemas, with notes, shown only when there is AI feedback) and "Seu comentário".
  - After saving, the same form edits it.
  - The student sees "Revisão do professor" with the teacher's name, the date, the verdict on the AI feedback
    and the comment, with a clear human label, next to the AI feedback.
- **Pending reviews.**
  - `/conversations?review=REQUESTED` lists the teacher's pending reviews, oldest first.
  - The teacher's "Esperando por você" on the home page gains "conversa para revisar".
  - The list and history show "Revisão pedida" and "Revisada" badges, and a "Feedback" badge when AI feedback
    exists.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `conversation-pages`: AI labels, the AI feedback section, the review request, the teacher's review form and
  the pending reviews list, including the home counter.

## Impact
- **`src/lib/conversations.ts`:** new types (`ConversationFeedback`, `ConversationReview`, `hasFeedback`,
  `reviewStatus`) and the functions `requestFeedback`, `requestReview`, `cancelReview`, `saveReview` and
  `countPendingReviews`, plus the `review` filter in `listConversations`.
- **`src/app/conversations/actions.ts`:** new Server Actions.
- **Components:**
  - new: `conversation-feedback.tsx`, `conversation-review.tsx` and the review form;
  - changed: the chat (AI labels, the unshare warning), the badges, the start form (AI notice) and the home page
    (the teacher's counter).
- **Dependencies:** educare-api change 20 must be deployed first.
