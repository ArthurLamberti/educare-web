# Proposal: Conversation practice with an AI (pages)

## Why
educare-api change 19 lets students practise written conversation with an AI (goal: 7 minutes of conversation
time and 6 messages), keep the history and share it with their teacher. The web app needs the pages for it.

## What Changes
- Student menu "Conversação" → `/conversations`: today's quota ("1 de 1 conversa disponível hoje"), the open
  conversation (if any) with "Continuar", and the history with topic, language, level, date, duration, a
  "Meta cumprida" badge and a "Compartilhada" badge.
- `/conversations/new`: the student picks a language, an optional level and a topic, either a suggested one
  (platform's and their teacher's, grouped) or their own ("Outro tema"). Starting replaces any open
  conversation, so the form says so when there is one.
- `/conversations/[id]` for the student: a chat with the AI. A progress bar towards the goal (time and
  messages), the send box (Enter sends, Shift+Enter breaks a line, 2000 characters), "Traduzir" under each AI
  message, "Encerrar conversa", and after it ends "Compartilhar com o professor" / "Parar de compartilhar".
  The page explains, in short, that the AI only talks about the topic.
- The same page, read-only, for the teacher and admins on shared conversations (with the stored
  translations). Teachers reach it from "Conversas" on each student in `/students` and from
  `/conversations?studentId=`, which lists only shared conversations.
- Teacher menu "Conversação" → `/conversations/topics`: their own suggested topics (create, edit, delete) next
  to the platform's (read only).
- `/students/[id]/edit`: "Conversas por dia" for teachers and admins (empty = school default, 0 to 50),
  saved apart from the rest of the form; the student list shows the effective limit.
- Home page for students: a "Conversação" card with what is left today and a link to continue or start.
- Errors from the API in plain Portuguese: daily limit (429 `CONVERSATION_LIMIT_REACHED`), too fast (429),
  conversation ended (409), AI unavailable (503), without losing what the student typed.

## Capabilities

### New Capabilities
- `conversation-pages`: start, chat, history, sharing, teacher view and topic management for AI conversations.

### Modified Capabilities
- `student-pages`: the student edit page and list gain the daily conversation limit.

## Impact
- Depends on educare-api change 19-add-ai-conversations.
- New `src/lib/conversations.ts` and `src/lib/conversation-topics.ts`; new `src/app/conversations/` pages and
  actions; new client components for the chat and the topic manager; edits to the header, home page and
  student pages. No new dependencies.
