# Design: Feedback on conversations, by the AI and by the teacher (pages)

## Context
- **Change 19 pages:** `/conversations/[id]` renders `ConversationChat` (a client component) with the detail
  read in the Server Component. Writes go through Server Actions in `src/app/conversations/actions.ts` that
  return `Result<T>`. The page is keyed by `${status}-${shared}`, so a state change re-mounts the chat with
  fresh server data.
- **API change 20:**
  - adds `feedback`, `review`, `hasFeedback`, `minimumFeedbackMessages` and `reviewStatus`;
  - adds the endpoints `POST /feedback`, `POST|DELETE /review-request` and `PUT /review`;
  - adds the `review` list filter.
- **Home page:** the teacher's "Esperando por você" is built from counts in `Todos`.

## Goals / Non-Goals

**Goals:**
- The AI origin of every piece of content is visible at a glance, and the human review is visually distinct.
- Feedback is generated only by an explicit click and shown from the stored copy afterwards.
- The new parts sit below the chat of an ended conversation and do not change the open-conversation
  experience, apart from the AI labels.

**Non-Goals:**
- Notifications beyond the home counter.
- Generating feedback for teachers.
- Editing or deleting AI feedback.

## Decisions

### Separate components below the chat
- **`ConversationFeedback`** (client): shows the stored feedback or the generate button, with its pending and
  error states. It calls `requestFeedbackAction(id)`, then `router.refresh()`.
- **`ConversationReview`** (client):
  - for the student, it shows the review status, the request and cancel buttons and the teacher's review;
  - for the teacher, it shows the review form.
- **The page** passes `owner`, `role`, `conversation`, `feedback` and `review`.
- **Remounting:** the page key becomes `${status}-${shared}-${hasFeedback}-${reviewStatus}`, so each change
  remounts the components with server data. This is the same approach as change 19, and it needs no client
  state syncing.

### Visual language: AI versus human
- **AI content** (messages, feedback) uses the existing AI bubble colours and a small "IA" pill with a sparkle
  glyph. The pill has `aria-label="Gerado por IA"`.
- **The teacher's review** uses a bordered card in the brand colour, with the teacher's name and a person
  glyph, never the pill.
- **The note** under the feedback title: "Feito por IA ({model}). Pode conter erros: se algo parecer
  estranho, peça a revisão do professor."

### Feedback rendering
- The feedback is rendered from its fields in fixed sections, each as plain text in React text nodes; never
  Markdown or HTML.
- Mistakes show as `original` struck through, then `correction`, with the explanation below.
- The level shows as "Nível estimado pela IA: B1", with a tooltip-free short note "estimativa, não é uma nota".

### Review form
- `useActionState` with `saveReviewAction(id, prev, formData)`, following the same pattern as the conversation
  limit form.
- The radio group is shown only when `feedback` exists. The notes textarea is shown when "Tem problemas" is
  chosen; its value is kept in the form if it is hidden again.
- API 400 errors map to `errors.comment`, `errors.aiFeedbackVerdict` and `errors.aiFeedbackNotes`.

### Confirmations in the page
- Requesting a review and unsharing with a pending review use the same inline confirm pattern as "Encerrar"
  in change 19; there are no browser dialogs.
- The unshare control receives `reviewStatus` so it can show the extra warning.

### Pending reviews view
- `/conversations` reads `searchParams.review`. For staff it adds two tabs: "Compartilhadas" (all) and
  "Revisões pendentes" (`review=REQUESTED`).
- The tabs are links, so the server renders each view and the URL is shareable.
- `countPendingReviews()` calls the list with `review=REQUESTED&size=1` and reads `totalElements`, like
  `countToGrade`.

### Errors
`conversationErrorMessage` gains:
- 409 "already been reviewed": "Esta conversa já foi revisada.";
- 409 "too few messages": "Converse um pouco mais para receber feedback.".

503 keeps its current message.

## Risks / Trade-offs
- **Generating takes a few seconds.** Server Actions run one at a time, and the button is disabled while
  pending, so a double click cannot cause two calls. The API also locks.
- **Refresh after generating.** `router.refresh()` re-reads the page instead of using the action's return
  value. This costs one more GET but keeps one source of truth.
- **Tabs on `/conversations` for staff.** They change a page teachers already use. The default tab stays the
  current list, so nothing they know moves.

## Open Questions
None.
