-- This new table leaves all previous Worker reads and writes unchanged.
-- The foreign key also deletes a lease when the previous Worker deletes its user.
CREATE TABLE transcription_leases (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  token TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
