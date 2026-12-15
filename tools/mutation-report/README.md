# Mutation report

The workflow `Mutation report`, in
[.github/workflows/mutation.yml](../../.github/workflows/mutation.yml),
runs these scripts on each pull request. A mutation tool makes small
changes, mutants, in the changed lines. Then it runs the tests against
each mutant. A test that fails with a mutant catches it. StrykerJS tests
the TypeScript, and `cargo-mutants` tests the Rust code. The report gives
a score and lists the mutants that no test caught. It is report only: it
never fails a pull request because of a score, and no ruleset requires it.

## In CI

The workflow runs when a pull request opens, gets a new push, or reopens.
A new push cancels the run of the older commit. It has three jobs:

- `TypeScript mutants` runs StrykerJS on the changed TypeScript lines.
- `Rust mutants` runs `cargo-mutants` on the changed Rust lines.
- `Mutation report` runs after both, also when one of them fails. It
  writes the report to its job summary and to one comment on the pull
  request. Each run updates that comment. When the job cannot write the
  comment, it prints a warning and does not fail.

Each language job diffs the head of the pull request from its merge base
with the base branch. [scope.ts](scope.ts) finds whether the diff has
changed lines of the language. When it finds none, the job skips the
install and the run. [no-changes.ts](no-changes.ts) first writes a
`no-changes` result, and the run replaces it. So when a job finds changed
lines but writes no result, the report shows that language as failed.
Each job uploads its output folder as the artifact
`mutation-typescript-<run ID>` or `mutation-rust-<run ID>` for 14 days.

The `env` block of the workflow sets two values.
`MUTATION_TIME_LIMIT_MINUTES` is the time limit of each run: 20 minutes.
GitHub stops each language job after 35 minutes. `MUTATION_DIFF_BASE` is
empty. A commit in it replaces the merge base in all three jobs. It is for
a manual proof of the runs on a pull request that changes few lines. Set
it in a temporary commit, and revert that commit before the merge.

### The TypeScript run

[stryker-run.ts](stryker-run.ts) runs StrykerJS with its Vitest runner for
two Vitest projects in turn: the root project of `vitest.config.ts`, then
`runner/sdk-helper`. The two projects share one time limit.

- The run mutates the changed lines of `.ts` and `.tsx` files under
  `src/`, `worker/`, `tools/`, `desktop/src/`, `desktop/renderer/`,
  `desktop/scripts/`, and `runner/sdk-helper/src/`. It skips test files,
  `*.test-support.ts` and `*.d.ts` files, and folders named `dev`,
  `test-support`, or `generated`.
- [test-choice.ts](test-choice.ts) follows the import graph back from each
  changed file to the test files that import it, directly or through other
  files. It gives StrykerJS at most 40 of each project: first a nearest
  test of each changed file, then the next nearest of each file in turn.
  When it finds none, the related mode of Vitest chooses the tests.
- StrykerJS first runs the chosen tests without mutants, and records which
  test reaches which mutant. Then, for each mutant, it runs only the tests
  that reach it.
- The reporter plugin [stryker-reporter.ts](stryker-reporter.ts) appends
  the list of mutants and each tested mutant to `stryker-events.jsonl`. So
  a run that stops at its time limit still gives the results that it has.

### The Rust run

[cargo-run.ts](cargo-run.ts) writes the diff of the changed `.rs` files to
`changed-rust.diff` in its output folder `<out>`. Then it runs
`cargo mutants --in-place --in-diff <out>/changed-rust.diff --workspace --output <out>`
with `CARGO_INCREMENTAL=1`. `cargo-mutants` first builds and tests the
crates of the mutants without a mutant. Then it builds each mutant and
runs the tests of its crate. The script counts the exit codes 0, 2, and 3
of `cargo-mutants` as a complete run, and each other code as a failed run.

## Run it locally

You need Node 24 from `.nvmrc`. The TypeScript run needs `npm ci`,
`ELECTRON_SKIP_BINARY_DOWNLOAD=1 npm --prefix desktop ci`, and
`npm ci --prefix runner`. The Rust run needs a Rust toolchain from
`rustup`, and `cargo install --locked cargo-mutants@27.1.0`.

Commit the change first, because the scripts read the diff between two
commits. The tools also change source files while they run, as
[Limits](#limits) says. So start from a clean tree, or use a separate
worktree. Run each command from the repository root:

```sh
git fetch origin main
base="$(git merge-base origin/main HEAD)"
node tools/mutation-report/scope.ts --language typescript --base "$base"
node tools/mutation-report/stryker-run.ts --base "$base" --time-limit-minutes 20
node tools/mutation-report/scope.ts --language rust --base "$base"
node tools/mutation-report/cargo-run.ts --base "$base" --time-limit-minutes 20
node tools/mutation-report/render-cli.ts --base "$base" --head HEAD \
  --typescript .context/mutation-report/typescript/result.json \
  --rust .context/mutation-report/rust/result.json
```

`scope.ts` prints `true` when the diff has changed lines of the language,
and `false` when it has none. With no changed lines, a run writes a
`no-changes` result and starts no mutation tool. `render-cli.ts` prints
the report. It shows a language with no `result.json` as failed.

Each script reads its options as `--name value`:

| Option | Scripts | Meaning |
| --- | --- | --- |
| `--language` | `scope.ts`, `no-changes.ts` | `typescript` or `rust`. Required. |
| `--base` | All | The commit to diff from. Required. The diff is `git diff <base>...<head>`, so it starts at the merge base of the two commits. |
| `--head` | All | The commit to diff to. `HEAD` by default. `render-cli.ts` requires it. For a run, it must be the commit that is checked out. |
| `--diff-file` | `scope.ts`, `stryker-run.ts`, `cargo-run.ts` | A diff from `git diff` to read in place of the diff of the two commits. |
| `--time-limit-minutes` | `stryker-run.ts`, `cargo-run.ts` | The time limit of the run, a number above 0. 20 by default. |
| `--out` | All but `render-cli.ts` | The output folder. `.context/mutation-report/<language>` by default. |
| `--typescript`, `--rust` | `render-cli.ts` | The `result.json` file of each language. |
| `--summary` | `render-cli.ts` | A file to append the report to. Without it, the report goes to stdout. |
| `--comment-file` | `render-cli.ts` | A file for the text of the pull request comment. |

On a 4-core computer, 11 TypeScript mutants took 2.4 minutes, and the
first test run took more than half of that time. 72 Rust mutants took 24
minutes. With an 8-minute limit, a run of the same 72 mutants tested 59.

## Outputs

Each run writes to its `--out` folder. Git ignores `.context/`.

| File | What it holds |
| --- | --- |
| `scope.json` | The language, the base, the head, and whether the diff has changed lines. |
| `result.json` | The result of the run, in the `MutationRun` format of [types.ts](types.ts). |
| `<project>/stryker-<project>.json`, `.log` | The StrykerJS options and output of one TypeScript project: `root` or `sdk-helper`. |
| `<project>/stryker-events.jsonl` | One line with the list of mutants, then one line for each tested mutant. |
| `<project>/stryker-tmp-<project>/` | The temporary folder of StrykerJS. While StrykerJS runs, it holds a backup of each source file that StrykerJS changed. |
| `changed-rust.diff`, `cargo-mutants.log` | The diff of the changed `.rs` files, and the output of `cargo-mutants`. |
| `mutants.out/` | The output of `cargo-mutants`. The script reads `mutants.json`, all mutants, and `outcomes.json`, the tested mutants. |
| `.context/mutation-report/comment.md` | In CI, the text of the pull request comment. The job `Mutation report` writes it. |

## Read the report

Each language section starts with a status: complete, stopped early, no
changed lines, or failed. A failed tool gives its exit code and the end of
its log in a code block, at most its last 20 lines and 2,800 characters.
Each TypeScript text names its Vitest project. The TypeScript section gives
the test choice: the test files that the run used, of the related test
files that it found. A complete or stopped run then gives the counts, two
scores, and lists of mutants. Each list gives one line for each file,
with its number of mutants and their lines. Under a file line, single
mutants follow, each with its line and its change: the `cargo-mutants`
name of a Rust mutant, or the mutator and the replacement text of a
TypeScript mutant. The comment stays under 64,000 characters, and the job
summary under 1,000,000 bytes, because GitHub drops a larger summary. The
file lines come first. Then single mutants fill the rest of the size: the
missed mutants of both languages, then the no-coverage mutants, then the
not-seen mutants. When the file lines do not all fit, a list shows the
first ones. Each list says how many files and mutants it leaves out, and
where they are. The job also prints a GitHub warning annotation at each
missed TypeScript mutant.

- **Caught**: a test failed with the mutant.
- **Timed out**: the tests ran too long with the mutant. The scores count
  it as caught.
- **Missed**: the tests ran with the mutant and passed.
- **No coverage**, TypeScript only: no chosen test runs the mutated code.
- **Not seen**, TypeScript only: a missed or no-coverage mutant in a file
  of the Worker bundles that Miniflare tests run. See [Limits](#limits).
- **Untested**: the run stopped at its time limit before it tested the
  mutant.
- **Unviable**, Rust only: the mutated code does not build.
- **Compile-error**, **Runtime-error**, and **Ignored**, TypeScript only:
  StrykerJS could not test the mutant, or it skipped the mutant.
  **Ignored static** is the number of ignored mutants that StrykerJS
  skipped because they are static. See [Limits](#limits).

The **score** is the caught and timed-out mutants, divided by the caught,
timed-out, missed, and no-coverage mutants. The **covered-code score**
leaves out the no-coverage mutants. A score is `none` when no mutant
counts. The other kinds of mutant are in neither score.

A missed or no-coverage mutant can show a behaviour that no test checks.
It is not always a gap: the mutant can change no behaviour, which can also
show code that nothing reads, or a test that the run did not choose can
catch it.

## Limits

- Many Worker tests run Worker bundles inside Miniflare, the local
  Workers runtime. StrykerJS cannot switch mutants or record coverage
  there. So the report shows a missed or no-coverage mutant as "not seen"
  when its file is in these bundles. The bundles hold each Worker runtime
  entry and each file that an entry imports, directly or through other
  files. That is nearly all Worker code, and the shared code that it
  imports, such as `src/shared/`. Tests also run some of this code in
  Node, such as the HTTP app. The scores leave a "not seen" mutant out. A
  Miniflare test can still catch it. `workerRuntimeFiles` in
  [test-choice.ts](test-choice.ts) finds these files.
- StrykerJS has no mutator that changes a number constant. It skips
  static mutants: mutants in code that runs only when a module loads.
- `cargo-mutants` runs only the tests of the crate of each mutant.
- The TypeScript run uses at most 40 test files for each project. A test
  outside them can catch a missed or no-coverage mutant.
- The runs mutate only added or changed lines. A change that only deletes
  lines gives no mutant.
- [timed-process.ts](timed-process.ts) sends SIGINT to the mutation tool
  at the time limit, and SIGKILL 5 seconds later. The report then says
  "stopped early" and gives the number of untested mutants. StrykerJS
  lists its mutants after its first test run, so a stop before that gives
  no count for that project.
- Both tools change source files in place while they run. They restore
  the files when they end or get SIGINT. A forced kill can leave a mutant
  in a file. So run them locally in a clean tree or a separate worktree,
  and check `git status` after a run.

## Development

```sh
npm run test -- tools/mutation-report
```

`npm run typecheck` checks the scripts through `tsconfig.node.json`.
`npm run exports:check` runs knip, which reads the entry scripts from
`knip.jsonc`. Add each new entry script there. Node 24 runs the scripts
directly, with no build step. When `.github/workflows/mutation.yml` pins
another `cargo-mutants` version, replace the fixture
[test-support/cargo-mutants-27.1.0/](test-support/cargo-mutants-27.1.0/)
with entries from a run of that version.

### Key code

- [scope.ts](scope.ts): prints whether the diff has changed lines of one language, and writes `scope.json`. It also has the reader of that file.
- [no-changes.ts](no-changes.ts): writes a `no-changes` result for one language.
- [stryker-run.ts](stryker-run.ts): chooses the tests, runs StrykerJS for each Vitest project, and writes the TypeScript result. `runStrykerMutation` takes the process runner, the clock, and the output folder as inputs, so that a test can give fakes.
- [stryker-child.ts](stryker-child.ts): runs one StrykerJS process. It gives StrykerJS the options file of its project, and StrykerJS reads and checks the file.
- [stryker-reporter.ts](stryker-reporter.ts): the StrykerJS reporter plugin that writes `stryker-events.jsonl`.
- [cargo-run.ts](cargo-run.ts): runs `cargo-mutants` on the changed Rust lines, and writes the Rust result. `runCargoMutation` takes the same inputs as `runStrykerMutation`.
- [render-cli.ts](render-cli.ts): reads both results, and writes the job summary, the comment, and the annotations. `writeMutationReport` takes the arguments, the environment, and the standard output, so that a test can call it.
- [shared.ts](shared.ts): the facts that several scripts share: the empty and failed results, the run identity, the exit rule of each tool, the changed-lines rule, the count names, and the value readers.
- [markdown.ts](markdown.ts): makes all report Markdown. The `mdText` template takes only Markdown and numbers, so raw text from a tool or a pull request fails the typecheck.
- [test-choice.ts](test-choice.ts), [result.ts](result.ts), and [render.ts](render.ts): the test choice, the kind of each mutant, and the report text with its scores.
- [import-graph.ts](import-graph.ts): the import graph of the TypeScript files of a project, which the test choice and the Worker runtime rule read.
- [render-lists.ts](render-lists.ts): the file lines and the single mutants of each list, within the size limit of the comment or the job summary.
- [annotations.ts](annotations.ts): the GitHub warning annotations, with the escapes of workflow commands.
