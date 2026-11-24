# conversation-pages Specification

## Purpose
The pages where a student practises a language in a written conversation with an AI: starting one on a topic, chatting towards the time goal, reading the history and sharing a conversation with the teacher. Teachers manage their own suggested topics and read the conversations their students share.

## Requirements

### Requirement: Conversation list
The web app SHALL provide `/conversations`. For a student it SHALL show how many conversations they can still
start today (from the API's quota), their open conversation, if any, with "Continuar", a "Nova conversa" button
(disabled with an explanation when nothing is left today), and their history, newest first, paged: topic,
language, level, start date in the school's time zone, conversation time, "Meta cumprida" when completed and
"Compartilhada" when shared. For a teacher or admin it SHALL list only conversations shared with them, with the
student's name, and accept `?studentId=` to show one student's.

#### Scenario: Student with an open conversation
- **WHEN** a student with an open conversation opens `/conversations`
- **THEN** that conversation is shown first with "Continuar", linking to its page

#### Scenario: Nothing left today
- **WHEN** the quota says 0 remaining
- **THEN** "Nova conversa" is disabled and the page says the limit is reached until tomorrow, suggesting the
  student talk to their teacher for more

#### Scenario: Teacher sees only shared conversations
- **WHEN** a teacher opens `/conversations?studentId=7`
- **THEN** only that student's shared conversations are listed, and an empty list says the student has not
  shared any yet

### Requirement: Start a conversation
The web app SHALL provide `/conversations/new` for students: a language select (from the API's languages), an
optional level select (from the level scale), and a topic: one of the suggested topics, grouped as the
platform's and the teacher's, each with its description, or "Outro tema" with a text field (up to 200
characters). Starting SHALL open the new conversation's page with the AI's first message. When the student has
an open conversation, the form SHALL warn that starting ends it.

#### Scenario: Own topic
- **WHEN** a student picks "Outro tema", types "Meu time de futebol" and starts
- **THEN** the conversation opens with that topic and the AI's first message

#### Scenario: Missing topic
- **WHEN** the student starts without choosing a topic or with "Outro tema" empty
- **THEN** the form shows "Escolha um tema" and nothing is sent

#### Scenario: Limit reached
- **WHEN** the API answers 429 with code `CONVERSATION_LIMIT_REACHED`
- **THEN** the form shows that today's conversations are used up and keeps the choices

#### Scenario: AI unavailable
- **WHEN** the API answers 503
- **THEN** the form says the conversation partner is unavailable right now and to try again in a few minutes,
  and keeps the choices

### Requirement: Chat with the AI
The conversation page SHALL show the messages in order, the student's on one side and the AI's on the other, as
plain text with line breaks kept (never as HTML or Markdown). While the conversation is open, the student SHALL
have a text box (up to 2000 characters, Enter sends, Shift+Enter breaks a line) and a send button. The sent
message SHALL appear at once, followed by a "digitando…" indicator until the reply arrives; the page SHALL keep
the latest message in view. Send SHALL stay disabled while a reply is pending and for 3 seconds after each
message.

#### Scenario: Send a message
- **WHEN** the student types a message and presses Enter
- **THEN** the message shows at once, then the AI's reply replaces the typing indicator and the progress updates

#### Scenario: Sending fails
- **WHEN** the API answers 503, 429 or another error
- **THEN** the student's message is removed from the chat, its text goes back into the box, and a short error
  explains what happened

#### Scenario: Conversation ended meanwhile
- **WHEN** the API answers 409 because the conversation ended (idle time or message limit)
- **THEN** the page reloads the conversation as ended and says why

### Requirement: Progress towards the goal
While a conversation is open, its page SHALL show progress towards the goal: conversation time out of the
minimum (as minutes:seconds) and student messages out of the minimum, from the API. Between messages the time
MAY advance as an estimate that never adds more than 2 minutes since the student's last message, and SHALL be
corrected by the API's value on each reply. When the goal is reached the page SHALL say so once ("Meta
cumprida! Você pode continuar ou encerrar."). Below the bar, a short note SHALL say that waiting does not count
and that the AI only talks about the topic.

#### Scenario: Goal reached
- **WHEN** a reply comes with `completed: true` for the first time
- **THEN** the bar shows complete and the page shows "Meta cumprida!"

#### Scenario: Student waits
- **WHEN** the student does not send anything for 5 minutes
- **THEN** the shown time has advanced by at most 2 minutes since their last message

### Requirement: Translate an AI message
Each AI message SHALL have "Traduzir" for the student who owns the conversation, unless the conversation is in
Portuguese. Clicking it SHALL show the Portuguese version under the message; a message already translated SHALL
show its translation with "Ocultar tradução" / "Ver tradução" without calling the API again. Teachers and admins
SHALL see stored translations but SHALL NOT have the button.

#### Scenario: Translate
- **WHEN** the student clicks "Traduzir" under an AI message
- **THEN** the Portuguese version appears under it, and stays after a reload

#### Scenario: Translation fails
- **WHEN** the API answers 503
- **THEN** the message shows that the translation is unavailable right now and the button stays

### Requirement: End a conversation
While a conversation is open, its page SHALL have "Encerrar conversa"; when the goal is not reached yet, it
SHALL ask for confirmation in the page (not a browser dialog) saying the goal will not count. An ended
conversation SHALL show its end date, conversation time, whether the goal was reached and no send box.

#### Scenario: End before the goal
- **WHEN** the student clicks "Encerrar conversa" at 3 minutes
- **THEN** the page asks to confirm that the goal will not be reached, and ends it only after confirmation

### Requirement: Share with the teacher
An ended conversation's page SHALL have, for its student, "Compartilhar com o professor" or, when shared,
"Compartilhada em {date}" with "Parar de compartilhar". The history SHALL show the shared state. Open
conversations SHALL NOT offer sharing.

#### Scenario: Share
- **WHEN** the student clicks "Compartilhar com o professor" on an ended conversation
- **THEN** the page shows it as shared and the teacher can now open it

### Requirement: Read-only conversation for staff
Teachers and admins SHALL open a shared conversation at `/conversations/[id]` read-only: student name, topic,
language, level, dates, conversation time, goal reached or not, and the messages with any stored translations.
A conversation the API reports as 404 (not shared or not theirs) SHALL show the not-found page.

#### Scenario: Unshared conversation
- **WHEN** a teacher opens a conversation that was unshared
- **THEN** the not-found page is shown

### Requirement: Teacher's suggested topics
The web app SHALL provide `/conversations/topics` for teachers: the platform's topics (read only) and their own,
each with title (up to 100 characters) and optional description (up to 500), with create, edit and delete.
Deleting SHALL ask for confirmation in the page and say that past conversations keep their topic. A duplicate
title (409) SHALL show next to the title field.

#### Scenario: Create a topic
- **WHEN** a teacher adds "Meu bairro" with a description
- **THEN** it appears in their list and their students see it when starting a conversation

#### Scenario: Duplicate title
- **WHEN** the teacher adds a title they already have, in any case
- **THEN** the form shows that the topic already exists

### Requirement: Conversation navigation
Students and teachers SHALL have "Conversação" in the menu: students go to `/conversations`, teachers to
`/conversations/topics`, which links to the shared conversations. The student list SHALL have a "Conversas"
link per student to `/conversations?studentId={id}`. The student home page SHALL show a "Conversação" card:
"Continuar conversa" when one is open, otherwise how many are left today with "Começar".

#### Scenario: Home card
- **WHEN** a student with 1 conversation left today and none open opens the home page
- **THEN** the card says 1 conversation is available today with "Começar"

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
