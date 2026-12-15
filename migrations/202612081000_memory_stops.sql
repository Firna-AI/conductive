-- A stop that keeps memory, so that the programs of a sandbox go on at its
-- next resume.
-- Both tables are new, so the previous Worker never reads or writes them.

-- A row: the sandbox of the workspace can hold the memory of its last stop,
-- and its next resume keeps that memory while the workspace token from
-- before kept_at is still the live token.
CREATE TABLE workspace_memory (
  workspace_id TEXT PRIMARY KEY REFERENCES workspaces(id) ON DELETE CASCADE,
  kept_at INTEGER NOT NULL
);

-- The environment of each earlier start since the last cold boot. Programs
-- that kept running through a memory stop can still hold these values, so
-- the output filters hide them too.
CREATE TABLE workspace_kept_environments (
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  environment_ciphertext TEXT NOT NULL,
  PRIMARY KEY (workspace_id, environment_ciphertext)
);
