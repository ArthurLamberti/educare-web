# student-flashcard-pages Specification

## Purpose
TBD - created by archiving change 14-prevent-duplicate-flashcards. Update Purpose after archive.

## Requirements

### Requirement: Duplicate flashcards feedback
When the API refuses a card as a duplicate, the card form SHALL show "Essa palavra já está nos flashcards do aluno" and keep the typed values. When cards are added in bulk or sent from a lesson's words, the page SHALL show how many were skipped as duplicates and which ones.

#### Scenario: Bulk with duplicates
- **WHEN** the teacher adds a list where two words already exist
- **THEN** the other cards are added and the page says that two cards already existed, naming them

#### Scenario: Single duplicate
- **WHEN** the teacher adds a card the student already has
- **THEN** the form shows "Essa palavra já está nos flashcards do aluno" with the typed values kept

### Requirement: AI mark on cards
Every card whose `source` is `AI` SHALL show the "IA" mark (announced to screen readers as "Gerado por IA"):
- in the teacher's card list of a student, also while editing it and after editing;
- in the student's flashcards list;
- on the card's front during a study session.

Cards with `source: TEACHER` SHALL show no mark.

#### Scenario: Teacher sees an AI card
- **WHEN** the teacher opens a student's flashcards with a card added from an AI suggestion
- **THEN** that card shows the "IA" mark and the teacher's own cards do not

#### Scenario: Studying an AI card
- **WHEN** the student studies a card added from an AI suggestion
- **THEN** the card shows the "IA" mark
