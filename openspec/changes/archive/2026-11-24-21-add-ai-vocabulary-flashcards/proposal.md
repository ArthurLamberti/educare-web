# Proposal: AI-suggested vocabulary into the student's flashcards (pages)

## Why
educare-api change 21 lets the student, or their teacher on a shared conversation, turn the words the AI suggested
in a feedback into flashcards. Those cards stay marked as AI-made. The web app needs the buttons for it, and needs
to show that mark wherever a card appears.

## What Changes
- **In the AI feedback's "Vocabulário"**, for the student and for their teacher:
  - each word has "+ Flashcard", or "Nos flashcards ✓" when the student already has it;
  - "Adicionar todas" adds every word not yet there;
  - after adding, the page says how many were added and names the ones that already existed.
- **The "IA" mark on AI cards**, so the origin is never lost:
  - in the teacher's card list of a student (`/students/[id]/flashcards`);
  - in the student's own list (`/flashcards`);
  - on the card during study (`/study`).

  Editing an AI card keeps the mark.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `conversation-pages`: adding the feedback's suggested words to flashcards.
- `student-flashcard-pages`: the "IA" mark on cards whose `source` is `AI`.

## Impact
- **`src/lib/conversations.ts`:** `inFlashcards` on vocabulary items, and `addVocabularyCards(id, items)`.
- **`src/lib/flashcards.ts` and the review types:** `source` on cards.
- **`src/app/conversations/actions.ts`:** `addVocabularyCardsAction`.
- **Components:** `conversation-feedback.tsx` (buttons), `card-editor.tsx` and `study-session.tsx` (the mark),
  and the pages that map cards into `CardItem`.
- **Dependencies:** educare-api change 21 must be deployed first, and change 20 must be archived before this one.
