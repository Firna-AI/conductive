# Org skills: the copy

This doc holds the requirements and the decisions in force for the copy of
the skills repository in each cloud computer. It covers when the runner
copies and checks the repository, and when a new commit reaches the
agents. It also covers what a failure or a changed repository does, and
why the app shows no state of the copies. It belongs to
[Org skills](org-skills.md), which gives the terms. A skills decision
number names a decision of the change that adds the skills repository, as
that doc says. A rules file decision number names a decision of the
change that adds the [rules file](org-skills-rules-file.md), as that doc
says.

## The copy

- The runner gets the newest commit of the skills repository when it
  starts. Then it checks the repository for new commits every 5 minutes
  while it runs, and fetches them (skills decision 1 B).
- No turn waits for a copy or a check. A check before a turn, at most once
  in 5 minutes, was rejected, because the turn then waits for GitHub.
- So a turn that starts before the first copy ends runs without the
  skills and the rules file of the repository.
- The copy follows the head of the default branch of the repository, as a
  [refresh](org-image.md#the-org-image) of the org image does.
- A new commit takes the place of the old one only after its whole fetch
  ends. No agent sees a half-written skill folder or rules file.
- The runner reads the rules file from the current copy at each turn
  (rules file decision 1 B). So a new commit of the rules file reaches
  each session at its next turn, as new skills do.
- A failed copy or check keeps the last good copy, also across a stop and
  a resume. The runner writes a warning to its log. No start and no turn
  fails.
- Reason: a skill that is missing or old makes no work unsafe. So the
  runner warns and continues, as the steps of the
  [context folder](repository-folders.md#the-context-folder) do.
- After the org removes its skills repository, the runner deletes its copy
  at its next start, or when it reads its settings again at a memory
  resume. The agents then get no skills and no rules file from it.
- After the org names another repository, the runner deletes the old copy
  at the same point, before it copies the new one. A failed first copy of
  the new repository gives no skills. The agents never keep the skills or
  the rules file of the old repository.
- The copy lives outside every repository folder. So Changes lists no
  file of the copy.

## No state of the copy

- The app shows no state of the copies, such as the commit of a copy, the
  time of its last check, or a failure (skills decision 7). The list comes
  from GitHub, not from the copies.
- The start steps of a workspace show no step for the copy.
- Each warning of a copy goes only to the runner log. So do the warnings
  of the rules file. The notices of the rules file come from GitHub, as
  the list does.
- A report of the result of each copy, from each runner to the Worker, was
  rejected for this version. It needs a new report from the runner.
- Risk: a copy that fails in one workspace shows nowhere in the app. The
  agents of that workspace then work without the skills and the rules
  file, or with old ones.
