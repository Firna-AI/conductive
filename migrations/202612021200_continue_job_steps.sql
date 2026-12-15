CREATE TABLE job_steps_next (
  job_id TEXT NOT NULL,
  step TEXT NOT NULL,
  job_kind TEXT NOT NULL CHECK (job_kind IN ('build', 'refresh', 'create', 'resume', 'continue')),
  org_id TEXT NOT NULL,
  workspace_id TEXT,
  started_at INTEGER NOT NULL,
  ended_at INTEGER,
  outcome TEXT CHECK (outcome IN ('done', 'failed')),
  worker_version TEXT,
  PRIMARY KEY (job_id, step)
);

INSERT INTO job_steps_next (
  job_id, step, job_kind, org_id, workspace_id, started_at, ended_at,
  outcome, worker_version
)
SELECT job_id, step, job_kind, org_id, workspace_id, started_at, ended_at,
  outcome, worker_version
FROM job_steps;

DROP TABLE job_steps;
ALTER TABLE job_steps_next RENAME TO job_steps;
CREATE INDEX job_steps_started ON job_steps(started_at);
CREATE INDEX job_steps_kind_step ON job_steps(job_kind, step, started_at);
CREATE INDEX job_steps_org ON job_steps(org_id);
