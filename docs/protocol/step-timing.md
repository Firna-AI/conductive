# Step timing

This doc holds the requirements and the decisions in force for the
`Server-Timing` header of the replies of the Worker, and for the
[job step records](#job-step-records) of builds, starts, and Continue. It
belongs to [Access and security](access-and-security.md). The terms are
those of the [architecture doc](../architecture.md#terms). A decision
number names a dated record, as
[Decision numbers](../architecture.md#decision-numbers) says. A
create-speed decision number names a decision of the change that
made the create of a workspace answer sooner. A preview timing decision
number names a decision of the change that added the header to the
previews.

## The rule

Create-speed decision 2 puts one rule for every `Server-Timing` header of
the app here. A rule in the create doc only was rejected, because each
route with a header would then repeat the limits. A create reply without
the header, with the durations in the Worker log, was rejected, because a
measurement then needs access to the Worker logs.

- Two replies of the Worker carry a `Server-Timing` header, with the
  duration of each step of the Worker:
  - each preview reply that passes every check (preview timing decision
    1), with the steps that
    [Terminal, previews, and desktop](terminal-previews-and-desktop.md)
    gives
  - the 201 reply of the [create of a workspace](create-a-workspace.md#the-create)
    (create-speed decision 1)
- Reason: only these durations show where a slow request waits.
- The steps of a create are `create`, `message`, and `project`. `create`
  holds the access checks, the plan of the workspace, and the wait until
  the workspace and its first message are stored. `message` gives the
  queued first message. `project` gives the state of the workspace for
  the reader.
- Each such header holds fixed step names and whole milliseconds, and no
  ID, address, or secret (create-speed decision 2).
- A refused request gets no such header, so a refusal does not show which
  check failed.
- A reply that gets a `Server-Timing` header later follows the same rules.
  Its doc names its steps here.

## Job step records

The perf work of November 2026 needs to measure each change from real
jobs. Cal chose these rules on 18 November 2026: one database record for every
kind of job (step decision 2), the step boundaries below (step decision
3), 90 days of retention (step decision 4), and no view for users (step
decision 5). A step decision number names a decision of the change that
added these records. On 1 December 2026, Cal chose records for Continue
too (faster-Continue decision C). A faster-Continue decision names a
decision of the change that made Continue faster. On 14 December 2026,
Cal chose records of the parts of a create request (start-speed decision
2B). On 15 December 2026, Cal chose that only workspace starts record
these parts (start-speed decision 4A). A start-speed decision names a
decision of the change that measured why cloud computers start slowly.

- The app records the begin and the end of each step of each build,
  refresh, create, and resume of a workspace (step decision 2). It also
  records them for each Continue (faster-Continue decision C).
- A step is each phase of the job, the request for its cloud computer,
  the wait until that computer is ready, and each start step that the
  workspace shows (step decision 3). For Continue, a step is each phase of
  the job: verify, resume, check, fetch, move, and publish.
- In a workspace create or resume, a step is also each part of the
  create request for a cloud computer that its provider reports
  (start-speed decision 2B). Builds and refreshes record no parts
  (start-speed decision 4A). Instabox reports the snapshot lookup, the
  create call, the wait until the machine is ready, the disk size change,
  and the environment write. Boat and E2B report no parts yet.
- Each retry of a create request in a workspace start gets its own step
  for each part, so the record of each call keeps its own begin, end, and
  outcome. A part that fails ends as failed.
- Reason: one Instabox create on 14 December 2026 spent 37 seconds in its
  create request. Its records could not show which part took the time.
- Reason for starts only: members wait for a workspace start, not for an
  image build. Parts for builds and refreshes were rejected, because they
  need a second place that keeps and writes the part marks of a build.
- Each run of a start also gets one record. A run is one piece of the
  start work, from the time that it was due to the real end of its work.
  The record gives its waits for the chat queue, the count and the time of
  its provider calls, command polls, and database calls, and the name and
  the time of its slowest call (step decision 3).
- Reason: the waits between steps and inside each run are the largest
  part of a start. Records of the steps alone cannot show them.
- Continue gets no run records. Reason: the run records hold fields that
  only a start has. Continue goes on at once when it waits for nothing, so
  the length of each phase shows where it waits.
- Each record holds fixed step names, the IDs of the job, the org, and the
  workspace, the times, the outcome, and the version of the Worker. It
  holds no step label, address, or secret. Reason: a label can hold the
  name of a repository or a branch.
- A record never fails or holds back the job that it measures.
- Only operators and agents read the records, through the database. The
  app shows them to no user (step decision 5). Reason: the goal is
  measurement. Step lengths in the build log and a panel in the operator
  section were rejected, because each changes what a screen shows for a
  measurement need.
- The app deletes each record after 90 days (step decision 4), and with
  its org. Reason: the perf work compares weeks. A record for the life of
  the org was rejected, because the records can grow to many gigabytes.
- Disk retention restarts and software image builds get no records yet.
