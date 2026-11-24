# Spec Delta

## ADDED Requirements

### Requirement: AI-generated content is labelled
Every place that shows content written by the AI SHALL say so:
- the start form SHALL say the student will talk with an AI;
- the conversation page SHALL say in its header that the partner is an AI;
- each AI message SHALL carry an "IA" mark that screen readers announce;
- the AI feedback SHALL be titled "Feedback gerado por IA", SHALL name the model and SHALL say it can contain
  mistakes, next to the option to ask for the teacher's review.

The teacher's review SHALL be labelled as written by the teacher, with their name, and SHALL never use the AI
styling.

#### Scenario: Chat header
- **WHEN** a student opens a conversation
- **THEN** the header says they are talking with an AI and each AI message shows the "IA" mark

#### Scenario: Feedback label
- **WHEN** a conversation has AI feedback
- **THEN** it is titled "Feedback gerado por IA", names the model and says it can contain mistakes, with
  "Pedir revisão do professor" next to it for the student

### Requirement: AI feedback on an ended conversation
On an ended conversation, its student SHALL see the stored feedback, or "Gerar feedback com IA" when there is
none. Under the configured minimum of their own messages, the page SHALL instead say why feedback is not
available. While the AI writes, the button SHALL be disabled and the page SHALL show that the feedback is being
generated.

The feedback SHALL be rendered from its fields, as plain text, in this order:
- "O que foi bem";
- "Para corrigir", each item showing the original, the correction and the explanation;
- "Vocabulário", each item showing the term, the meaning and the example;
- "Dica para a próxima";
- "Nível estimado pela IA", omitted when the API gives none.

An API 503 SHALL show "A IA não está disponível agora; tente de novo em instantes" and keep the button. Once the
feedback exists, the page SHALL show it on every visit without asking the API to generate it again. Teachers
and admins SHALL see the feedback read only on shared conversations. Open conversations SHALL show no feedback
section.

#### Scenario: Generate feedback
- **WHEN** the student clicks "Gerar feedback com IA" on an ended conversation with enough messages
- **THEN** the page shows the waiting state and then the feedback with its sections

#### Scenario: Returning to the conversation
- **WHEN** the student opens a conversation that already has feedback
- **THEN** the feedback is shown with no button to generate it

#### Scenario: Too short
- **WHEN** the student opens an ended conversation with 2 messages of theirs
- **THEN** the page says feedback needs at least 3 of their messages and offers no button

#### Scenario: AI unavailable
- **WHEN** generating fails with 503
- **THEN** the page shows the unavailable message and the button can be used again

### Requirement: Request a human review
On an ended conversation that has not been reviewed, its student SHALL have "Pedir revisão do professor". The
button SHALL ask for confirmation in the page, saying the conversation will be shared with the teacher. After
the request, the page SHALL show "Revisão pedida em {date}" with "Cancelar pedido", and the conversation SHALL
show as shared. Stopping sharing while a review is pending SHALL ask for confirmation, saying the request will
be cancelled. A reviewed conversation SHALL offer no new request.

#### Scenario: Request a review
- **WHEN** the student confirms "Pedir revisão do professor" on a conversation that is not shared
- **THEN** the page shows "Revisão pedida em {date}" and the conversation as shared

#### Scenario: Unshare with a pending review
- **WHEN** the student clicks "Parar de compartilhar" with a pending review
- **THEN** the page warns that the review request will be cancelled before doing it

### Requirement: Teacher's review
On a shared conversation whose review is requested or done, the student's teacher SHALL see a review form:
- "Sobre o feedback da IA", with "Correto" or "Tem problemas", shown only when there is AI feedback;
- "O que a IA errou?", required with "Tem problemas", up to 2000 characters;
- "Seu comentário para o aluno", required, up to 4000 characters.

API field errors SHALL show next to their fields. After saving, the page SHALL show the review, and the teacher
SHALL be able to edit it. The student SHALL see "Revisão do professor" with the teacher's name, the date, "O
professor confirmou o feedback da IA" or "O professor apontou problemas no feedback da IA" with the notes, and
the comment. Admins SHALL see the review read only.

#### Scenario: Teacher reviews
- **WHEN** the teacher chooses "Tem problemas", writes the notes and a comment, and saves
- **THEN** the page shows the review, and the student sees it with the teacher's name

#### Scenario: Notes missing
- **WHEN** the teacher chooses "Tem problemas" without notes
- **THEN** the form shows an error next to "O que a IA errou?"

### Requirement: Pending reviews
`/conversations` for a teacher SHALL have a "Revisões pendentes" view (`?review=REQUESTED`), listing their
students' conversations waiting for a review, oldest request first, with the student's name and the request
date. An empty view SHALL say there is nothing to review. The teacher's "Esperando por você" on the home page
SHALL include "conversa para revisar" or "conversas para revisar", with the count, linking to that view.
Conversation lists SHALL show "Feedback" when a conversation has AI feedback, and "Revisão pedida" or "Revisada"
for its review.

#### Scenario: Pending count on the home page
- **WHEN** a teacher with 2 requested reviews opens the home page
- **THEN** "Esperando por você" shows 2 "conversas para revisar", linking to the pending reviews

#### Scenario: Nothing pending
- **WHEN** a teacher with no requested reviews opens `/conversations?review=REQUESTED`
- **THEN** the page says there is no conversation to review
