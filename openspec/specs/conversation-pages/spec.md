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
