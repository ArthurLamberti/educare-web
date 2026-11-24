# Tasks

## 1. Data access

- [x] 1.1 Add `inFlashcards` to the vocabulary type and `addVocabularyCards(id, items)` in `src/lib/conversations.ts`, and `source` on cards in `src/lib/flashcards.ts` and on the queue card type. Add `addVocabularyCardsAction`, which revalidates the conversation, `/flashcards` and `/students/[id]/flashcards`. Verify: `npm run typecheck` passes.

## 2. Pages

- [x] 2.1 In `ConversationFeedback`'s vocabulary, for the student and the teacher, show "+ Flashcard" or "Nos flashcards ✓" per word and "Adicionar todas" (when two or more words are not yet cards), with the result message (added with the "IA" mark, skipped words named) and API errors. Admins get no buttons. Verify: the browser check in 3.2.
- [x] 2.2 Show the "IA" mark (`AiMark`) for `source: AI` in `CardRow` (teacher and student lists, before and after editing) and in the study session's header row. Pass `source` through every place that builds a `CardItem`. Verify: the browser check in 3.2.

## 3. Checks

- [x] 3.1 Run `npm run typecheck`, `npm run lint` and `npm run build`. Verify: all three pass.
- [x] 3.2 Manual check against the local API with change 21, without any new AI call, using stored feedback:
  1. As the student, add one word, then use "Adicionar todas" on another conversation that has a word already in the flashcards, and see the messages.
  2. See the "IA" mark in `/flashcards` and in `/study`.
  3. As the teacher, see the mark in the student's cards, edit the card and see that the mark stays, then add a word from a shared conversation.

  Verify: the results are reported to the user.
