# Tasks

## 1. Data access

- [x] 1.1 In `src/lib/conversations.ts`:
  - add the types `ConversationFeedback` (mistakes, vocabulary, `generatedBy`, model) and `ConversationReview`;
  - add `hasFeedback`, `minimumFeedbackMessages` and `reviewStatus` to `Conversation`, and `feedback` and
    `review` to `ConversationDetail`;
  - add `requestFeedback`, `requestReview`, `cancelReviewRequest`, `saveReview` and `countPendingReviews`, and a
    `review` option on `listConversations`;
  - map the two new 409 messages in `conversationErrorMessage`.

  Verify: `npm run typecheck` passes.
- [x] 1.2 Add Server Actions to `src/app/conversations/actions.ts`:
  - `requestFeedbackAction`, `requestReviewAction` and `cancelReviewAction`, returning `Result`;
  - `saveReviewAction` with `useActionState` state: field errors from the API, and validation before sending
    (comment required, max 4000; notes required with "Tem problemas", max 2000).

  Verify: typecheck and lint pass.

## 2. AI labels

- [x] 2.1 Add the AI labels:
  - an `AiMark` pill, with `aria-label="Gerado por IA"`, on every AI message;
  - "Você está conversando com uma IA" in the chat header;
  - an AI notice in the start form.

  Verify: the browser check in 5.2 shows the labels, and a screen-reader name is present (read with
  `read_page`).

## 3. Feedback and review for the student

- [x] 3.1 Add `ConversationFeedback` and use it on `/conversations/[id]` for ended conversations:
  - the button, or the "too short" text, based on `minimumFeedbackMessages`;
  - the waiting state, then the 503 message with the button kept;
  - the sections rendered as text, and the label with the model and the "pode conter erros" note;
  - read only for staff.

  Also extend the page key with `hasFeedback` and `reviewStatus`. Verify: the browser check in 5.2.
- [x] 3.2 Add `ConversationReview` for the student:
  - request with confirmation (saying it shares the conversation), "Revisão pedida em {date}" and "Cancelar pedido";
  - the teacher's review card, with the verdict text and the comment;
  - the unshare warning when the review is pending.

  Verify: the browser check in 5.2.

## 4. Teacher pages

- [x] 4.1 Add the review form to `ConversationReview` for the teacher:
  - the verdict radios only when there is feedback, and the notes when "Tem problemas" is chosen;
  - the comment, with field errors;
  - editing after saving; admins see it read only.

  Verify: the browser check in 5.2.
- [x] 4.2 On `/conversations` for staff, add the "Compartilhadas" and "Revisões pendentes" tabs
  (`?review=REQUESTED`, oldest first, the request date, an empty-state text). Show the "Feedback", "Revisão
  pedida" and "Revisada" badges in all lists and in the student history. Verify: the browser check in 5.2.
- [x] 4.3 Add "conversa(s) para revisar" to the teacher's "Esperando por você", from `countPendingReviews()` and
  linking to `/conversations?review=REQUESTED`. Verify: the browser check in 5.2.

## 5. Checks

- [x] 5.1 Run `npm run typecheck`, `npm run lint` and `npm run build`. Verify: all three pass.
- [x] 5.2 Manual check against a local API with change 20, with the user's approval for the AI spend:
  1. As the student, end a conversation, generate feedback (labels, sections), reload (no new AI call in the
     API log) and request a review (confirmation, shared).
  2. As the teacher, see the home counter and the pending tab, then save a review with "Tem problemas" (an
     error without notes, then success).
  3. As the student, see the teacher's review.
  4. Unshare with a pending review on another conversation, and see the warning.

  Verify: the results are reported to the user.
