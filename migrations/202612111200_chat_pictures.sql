-- Stored chat pictures: a copy of each picture of a chat, in the bucket
-- CHAT_ATTACHMENTS under the prefix chat-pictures/, so that the chat can
-- show it while the cloud computer does not run.
-- The table is new, so the previous Worker never reads or writes it.
-- No column has a foreign key. So the previous Worker, which does not know
-- this table, can still delete an org. The sweep of the stored pictures then
-- deletes the rows of each workspace that is gone.
CREATE TABLE chat_pictures (
  object_key TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  workspace_id TEXT NOT NULL,
  -- 'attachment': an attached image. Its source is the file ID, and its
  -- message ID is empty, so a file has one stored picture in its workspace.
  -- 'answer': a picture of an agent message. Its message ID is the ID of
  -- that message in the chat, which holds its turn, and its source is the
  -- image address as the agent wrote it.
  kind TEXT NOT NULL CHECK (kind IN ('attachment', 'answer')),
  message_id TEXT NOT NULL,
  source TEXT NOT NULL,
  -- The format of the picture, which the read gives to the browser.
  media_type TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  -- Null while the write of the object runs. A read skips such a row, and
  -- the sweep deletes it when its write did not finish.
  stored_at INTEGER,
  UNIQUE (workspace_id, kind, message_id, source)
);
CREATE INDEX chat_pictures_org ON chat_pictures(org_id);
CREATE INDEX chat_pictures_unfinished ON chat_pictures(created_at)
  WHERE stored_at IS NULL;
