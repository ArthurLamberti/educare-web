# Design: AI-suggested vocabulary into the student's flashcards (pages)

## Context
- **The feedback:** `ConversationFeedback` (change 20) renders the feedback, generating it with a client button.
  The page is keyed so that it remounts when server data changes.
- **Cards:** cards are shown in three places, each with its own type:
  - `card-editor.tsx` with `CardItem`, for the teacher's list of a student and the student's list;
  - `study-session.tsx` with the queue card.
- **The "IA" mark:** `AiMark` from `conversation-badges.tsx`.

## Goals / Non-Goals

**Goals:**
- Adding a word takes one click, and the result is visible at once.
- The "IA" mark looks the same on cards as in the conversation.

**Non-Goals:**
- A new card form for students.
- Filtering cards by source.

## Decisions

### Vocabulary buttons in the feedback view
- **Visibility:** `FeedbackView` gets `canAdd` (the conversation's student, or a teacher) and the conversation id.
- **Calling the API:** one `useTransition` calls `addVocabularyCardsAction(id, items)`, with one position for a
  single word or all the unmarked positions for "Adicionar todas".
- **Local state:** the added positions are kept in a `Set`, so the words switch to "Nos flashcards ✓" without
  waiting. Skipped words are matched back by term, and both outcomes count as "in the flashcards".
- **Refresh:** the action revalidates the conversation page, the student's `/flashcards` and the teacher's
  `/students/[id]/flashcards`.

### The mark on cards
- **Types:** `source` is added to `Card` in `src/lib/flashcards.ts`, to the queue card type and to `CardItem`.
- **The list:** `CardRow` shows `AiMark` next to the front.
- **Study:** `StudySession` shows `AiMark` in the header row next to the "Novo" pill, so the card face keeps its
  index-card look.

## Risks / Trade-offs
- **Two people adding the same word.** If the teacher and the student add the same word at nearly the same time,
  one of them sees it in "already existed". That is correct and harmless.

## Open Questions
None.
