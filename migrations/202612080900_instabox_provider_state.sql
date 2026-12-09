-- One row for each private port of an Instabox machine. Instabox shows the
-- token of a port only once, and a new token ends the old one. So a caller
-- first claims the row, and only the claimant publishes the port and saves
-- its token. ciphertext stays null until that save. publish_claim names the
-- claimant, and publish_claim_until ends its lease in Unix milliseconds.
CREATE TABLE instabox_port_tokens (
  provider_account TEXT NOT NULL,
  sandbox_id TEXT NOT NULL,
  port INTEGER NOT NULL CHECK (port BETWEEN 1 AND 65535),
  ciphertext TEXT,
  publish_claim TEXT,
  publish_claim_until INTEGER,
  PRIMARY KEY (provider_account, sandbox_id, port)
);

CREATE TABLE instabox_snapshots (
  provider_account TEXT NOT NULL,
  name TEXT NOT NULL,
  source_sandbox_id TEXT NOT NULL,
  snapshot_id TEXT,
  state TEXT NOT NULL DEFAULT 'pending'
    CHECK (state IN ('pending', 'ready', 'deleted')),
  PRIMARY KEY (provider_account, name)
);
