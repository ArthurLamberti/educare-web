# Spec Delta

## ADDED Requirements

### Requirement: Add suggested vocabulary to flashcards
In the AI feedback's "Vocabulário", the conversation's student and, on a shared conversation, their teacher SHALL see for each word "+ Flashcard", or "Nos flashcards ✓" when the API reports `inFlashcards`. "Adicionar todas" SHALL appear when at least two words are not yet cards, and SHALL add all of them. While adding, the buttons SHALL be disabled. After adding:
- the words SHALL show "Nos flashcards ✓";
- the page SHALL say how many cards were added, mentioning that they carry the "IA" mark;
- words skipped because the student already had them SHALL be named.

Admins SHALL see the vocabulary without buttons. API errors SHALL be shown next to the vocabulary, for example the card limit (409).

#### Scenario: Add one word
- **WHEN** the student clicks "+ Flashcard" on "sightseeing"
- **THEN** the word shows "Nos flashcards ✓" and the page says one card was added with the "IA" mark

#### Scenario: Add all
- **WHEN** the student, who already has "trip", clicks "Adicionar todas" with three words not yet marked
- **THEN** all words show "Nos flashcards ✓" and the page names any word that already existed

#### Scenario: Teacher adds for the student
- **WHEN** the teacher clicks "+ Flashcard" on a shared conversation
- **THEN** the card goes to that student's flashcards with the "IA" mark
