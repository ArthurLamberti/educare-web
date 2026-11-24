# Spec Delta

## ADDED Requirements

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
