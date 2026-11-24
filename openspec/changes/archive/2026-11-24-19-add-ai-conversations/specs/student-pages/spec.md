# Spec Delta

## ADDED Requirements

### Requirement: Daily conversation limit
`/students/{id}/edit` SHALL have, for teachers and admins, a separate "Conversas por dia" form: a number from 0
to 50, empty meaning the school's default, showing the effective value next to it ("Padrão: 1"). It SHALL save
on its own button through the API, without the rest of the form, and confirm it was saved. The student list
SHALL show each student's effective daily limit.

#### Scenario: Raise the limit
- **WHEN** a teacher sets 3 and saves
- **THEN** the page confirms it, and the student can start 3 conversations that day

#### Scenario: Back to the default
- **WHEN** the teacher clears the field and saves
- **THEN** the student follows the default again and the page shows "Padrão: 1"

#### Scenario: Out of range
- **WHEN** the teacher types 60
- **THEN** the form shows that the limit is from 0 to 50 and nothing is saved
