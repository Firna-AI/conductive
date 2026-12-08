CREATE TABLE instabox_port_tokens (
  provider_account TEXT NOT NULL,
  sandbox_id TEXT NOT NULL,
  port INTEGER NOT NULL CHECK (port BETWEEN 1 AND 65535),
  ciphertext TEXT NOT NULL,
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
