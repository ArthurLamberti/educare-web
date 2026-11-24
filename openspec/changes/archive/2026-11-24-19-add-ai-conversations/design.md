# Design: Conversation practice with an AI (pages)

## Context
See proposal.md - Why. The API (educare-api change 19) already enforces every rule: goal, 3 seconds between
messages, daily limit, message limit, idle end, sharing. The browser never calls the API: reads happen in Server
Components and writes in Server Actions through `src/lib/api.ts`. The chat is the first page where the user
writes many times in a row and waits about a second for each answer, so it cannot be a plain form with a page
reload per message.

## Goals / Non-Goals

**Goals:**
- A chat that feels immediate (optimistic message, typing indicator) on top of Server Actions.
- Show the API's rules as friendly messages before or after the API applies them, never re-implement them as
  the source of truth.

**Non-Goals:**
- Streaming the AI's reply word by word (the API answers whole replies of 2 to 4 sentences in about 1 s).
- Buying more conversations (plans come later); the limit page only points to the teacher.
- Voice, corrections, or scoring of the student's messages.

## Decisions

### Chat as one client component fed by the server page
`/conversations/[id]/page.tsx` loads the conversation (`GET /api/conversations/{id}`) on the server and passes it
to a `ConversationChat` client component. The component keeps the messages and the progress in state and calls
Server Actions: `sendMessageAction`, `translateAction`, `endConversationAction`, `shareAction`. Each action
returns `{ data } | { message, status }` instead of throwing, as `study/actions.ts` does, so the chat can keep
its state on errors. After end and share the action also calls `revalidatePath("/conversations")`.

*Alternative:* a route handler proxy and `fetch` from the browser. Rejected: it would break the "browser never
calls the API" rule and duplicate the session handling.

### Optimistic send with rollback
On send, the component appends the student's message with a temporary id and a typing indicator, inside
`startTransition`. On success it replaces both with the API's `message` and `reply` and takes the new
`conversation` progress. On failure it removes the temporary message, puts the text back in the box and shows
the error. `useOptimistic` is not used because the rollback must restore the typed text, which a plain state
update does more simply.

### The 3-second rule in the UI
After each successful send the button stays disabled for 3 s (a timer), matching
`educare.conversation.min-message-interval`. A 429 without `code` still shows "Espere um instante antes de
enviar de novo" in case the client timer and the server disagree. The interval is a constant in the component;
if the API setting changes, only the hint is wrong, never the rule.

### Live progress estimate
The API updates `durationSeconds` only when the student sends a message: each interval counts up to 2 minutes.
The bar shows `durationSeconds + min(now - lastStudentMessageAt, 120 s)`, refreshed every second, where
`lastStudentMessageAt` is the `createdAt` of the student's last message (or `startedAt`). The 120 s cap is the
API's `max-gap` default, kept as a constant. The estimate never reports the goal as reached: "Meta cumprida"
comes only from `completed` in an API response, so a wrong estimate can only be off for a few seconds.

### Errors mapped once
`src/lib/conversations.ts` exports `conversationErrorMessage(error)`, mapping status and `code` to Portuguese
text: 429 + `CONVERSATION_LIMIT_REACHED`, 429, 409 (with the API's detail), 503, 404, otherwise the API message.
All conversation actions use it.

### Rendering messages
Messages are shown as plain text with `whitespace-pre-wrap`, never through `<Markdown>`: AI and student text is
untrusted and has no formatting to keep. Long words wrap (`break-words`).

### Confirmations in the page
"Encerrar conversa" before the goal and deleting a topic use an inline confirm step (button turns into
"Confirmar" / "Cancelar"), since browser dialogs are avoided in this app.

### Topic manager
`/conversations/topics` reuses the pattern of `CategoryManager`: a client component with create, inline edit
and delete through Server Actions, the page re-rendered by `revalidatePath`. Platform topics come from the same
`GET /api/conversation-topics` (`source: PLATFORM`) and are shown above, without actions.

### Daily limit on the student page
A small `ConversationLimitForm` (client, `useActionState`) on `/students/[id]/edit`, under the student form,
posting to `PUT /api/students/{id}/conversation-limit`. It is separate from `StudentForm` because the API has a
separate endpoint and the limit is not part of editing the student's details.

## Risks / Trade-offs
- [Client constants drift from API settings (3 s, 2 min)] → they only affect hints and the estimate; the API
  stays the source of truth and every reply corrects the bar.
- [A reply takes several seconds when the AI is slow] → the typing indicator stays and the send button is
  disabled; the API times out at 30 s and answers 503, which the chat reports.
- [The student leaves the page with a reply pending] → the API saves both messages before answering, so the
  reply shows when they come back.

## Open Questions
None.
