# Tasks

## 1. Data access
- [x] 1.1 `src/lib/conversations.ts`: types, list (with `studentId`), get, quota, start, send, translate, end,
  share, unshare, languages, and `conversationErrorMessage`
- [x] 1.2 `src/lib/conversation-topics.ts`: list, create, update, delete
- [x] 1.3 `src/lib/students.ts`: `conversationsPerDay` and `effectiveConversationsPerDay` in `Student`, and
  `setConversationLimit`

## 2. Student pages
- [x] 2.1 `/conversations`: quota, open conversation, "Nova conversa", paged history with badges
- [x] 2.2 `/conversations/new`: language, level and topic form (suggested grouped, or "Outro tema"), warning
  about the open conversation, start action with errors
- [x] 2.3 `ConversationChat`: messages as plain text, send box (Enter / Shift+Enter, 2000 characters),
  optimistic send with rollback, typing indicator, 3-second wait, scroll to the latest message
- [x] 2.4 Progress bar with the live estimate and "Meta cumprida!"
- [x] 2.5 "Traduzir" / "Ver tradução" / "Ocultar tradução" on AI messages
- [x] 2.6 "Encerrar conversa" with in-page confirmation before the goal; ended view
- [x] 2.7 Share and unshare on ended conversations

## 3. Teacher and admin pages
- [x] 3.1 Read-only `/conversations/[id]` for staff, 404 as not found
- [x] 3.2 `/conversations` for staff: shared conversations, `?studentId=` filter
- [x] 3.3 `/conversations/topics`: platform topics read only, teacher's topics create, edit, delete
- [x] 3.4 `ConversationLimitForm` on `/students/[id]/edit`; effective limit and "Conversas" link in `/students`

## 4. Navigation and home
- [x] 4.1 "Conversação" in the student and teacher menus
- [x] 4.2 Student home card (continue, or what is left today with "Começar")
- [x] 4.3 `loading.tsx` and `error.tsx` for the new routes

## 5. Checks
- [x] 5.1 Lint, typecheck, build
- [x] 5.2 By hand against the local API: a full conversation as a student (send, translate, end, share), the
  teacher reading it, a topic created by the teacher showing for the student, the limit reached
