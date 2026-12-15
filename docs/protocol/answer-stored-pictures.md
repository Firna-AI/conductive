# File mentions: stored pictures in answers

This page belongs to
[File mentions: files in answers](file-mentions-answers.md), whose
section [Pictures in answers](file-mentions-answers.md#pictures-in-answers)
states the pictures of the answers of the agents and the live read. This
page states the stored picture of each such picture. A stored picture is
a term of the [architecture doc](../architecture.md#terms). A decision
number names a dated record, as
[Decision numbers](../architecture.md#decision-numbers) says. A
stored-picture decision number names a decision of the change that keeps
a stored picture of each chat picture. The
[mockup catalogue](../mockups/catalogue-workspace-tools.md) draws these
screens at `app/file-mentions/answers/stopped`,
`app/file-mentions/answers/archived`, and
`app/file-mentions/answers/stored-copy`.

- The app keeps a stored picture of each image of an agent message that
  shows as a picture: a copy of its picture file in the storage of the
  app, outside the cloud computer (stored-picture decision 1 C). It makes
  the copy when the agent message ends, also for a message in the work of
  a turn.
- Reason: the chat then shows the pictures of a conversation while the
  cloud computer does not run, and the cloud computer runs when the
  message ends. The app keeps the attached images in the same store, as
  [Chips of attached files](file-mentions.md#chips-of-attached-files)
  says, so one access rule and one deletion rule hold for each picture.
- Only a picture file from 1 byte up to the read limit of 5 MiB gets a
  stored picture. A larger file, an empty file, a file that the copy
  cannot read, a file whose label hides a secret value in the tree, and
  an image of an answer from before stored pictures get none. Such an
  image keeps the rules of the live read.
- Reason: one limit holds for each picture of the chat. A smaller limit
  was not chosen, because it would refuse pictures that the chat shows.
  An empty file has no picture to keep. The chat shows no picture of a
  file whose label hides a secret value, as
  [Pictures in answers](file-mentions-answers.md#pictures-in-answers)
  says, so a copy of it would keep a picture that the chat never shows.
- A failed copy stores nothing and fails no turn. The copy never starts
  or resumes the cloud computer.
- Each agent message has its own stored picture of each image, which the
  chat finds by the message and the address of the image as the agent
  wrote it. So an older answer keeps its own picture when an agent saves
  a new picture under the same name. The chat finds it so whatever
  repository folder it has now, also after a change of the repository,
  and while it has no folder.
- The chat shows the stored picture when one exists, also while the cloud
  computer runs. It makes a live read only for an image without one.
  Reason: the stored picture is what the message showed, and it costs no
  read of the cloud computer.
- The stored pictures show in each state of the cloud computer: while it
  starts or resumes, while it runs or is stopped, and after a failed
  start. They also show in an archived workspace, with or without a kept
  cloud computer, in a suspended org, and in each chat without a tree.
- Reason: the chat of such a workspace stays readable, and its cloud
  computer does not run.
- The app serves a stored picture until the end of Restore of its
  workspace, 14 days after the Archive (stored-picture decision 2 B). A
  scheduled cleanup then deletes it, apart from the delete of the cloud
  computer, as [Removed workspaces](removed-workspaces.md) says. So a
  removed workspace shows each image as its label.
- Reason: a stored picture then lives no longer than the file in the
  cloud computer. A stored picture for the life of the chat history, and
  for a fixed time such as 90 days, were not chosen.
- While the cloud computer does not run, a press on a stored picture opens
  it with no resume, as [Stored pictures](file-pictures.md#stored-pictures)
  says. While the cloud computer runs, the press opens the file tab.
- Reason: a resume that the member did not ask for costs money, and the
  chip of an attached image acts the same (stored-picture decision 3 C).
- Stored pictures need no change of the runner, so they work with each
  runner.
- Risk: a picture hides no secret value. File content hides no value
  either, as
  [Secrets that users enter](tokens-and-secrets.md#secrets-that-users-enter)
  says. A stored picture keeps a value that its file showed, also after
  an agent changes or deletes the file. The app serves it until the
  workspace is removed, and the cleanup deletes it after that.
  No filter hides a value in a picture, because no exact filter for pixels
  exists.
- These ways were not chosen (stored-picture decision 1):
  - Stored pictures only of attached images, or only of agent pictures.
    Each leaves one kind of chat picture without a stored picture.
  - Small copies of about 480 pixels. They need an image library in the
    Worker and blur wide screenshots.
  - A resume for pictures, which costs money. A read of the disk of a
    stopped cloud computer, which no provider gives.
  - A copy on the device. Other members and devices then get no picture,
    and no chat stays on the disk of the device.
  - A copy when a tab first shows a picture. It misses each picture that
    no tab showed in time, such as in an automation run.
  - A push of the pictures by the runner, or a copy of each picture of the
    context folder. Each needs a runner change, and the second stores
    pictures that no message shows.
  - Pictures as `data:` text in the answer. A runner event holds at most
    1 MiB, and the text costs model tokens.
