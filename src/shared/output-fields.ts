import type { ChangedFile } from './generated/ChangedFile'
import type { ChangesResponse } from './generated/ChangesResponse'
import type { DiffResponse } from './generated/DiffResponse'
import type { FileEntry } from './generated/FileEntry'
import type { FileResponse } from './generated/FileResponse'
import type { FileTreeResponse } from './generated/FileTreeResponse'
import type { RunnerFileEvent } from './generated/RunnerFileEvent'
import type { RunnerEvent } from './generated/RunnerEvent'
import type { AgentSkill } from './generated/AgentSkill'
import type { GitHubBanner } from './github'
import { movedBaseLabel } from './moved-base-label'
import type { ChatEvent } from './chat-events'
import type {
  ChangeRepositoryResponse,
  ContinueWorkspaceResponse,
  LocalWork,
} from './workspaces'
export type FilterText = (value: string) => string

export function filterPathLabel<
  T extends { path: string; displayPath?: string },
>(value: T, text: FilterText): T & { displayPath?: string } {
  const displayPath = text(value.displayPath || value.path)
  return displayPath === value.path && value.displayPath === undefined
    ? value
    : { ...value, displayPath }
}

function baseLabel<
  T extends { baseBranch: string; displayBaseBranch?: string },
>(value: T, text: FilterText): T {
  const displayBaseBranch = text(value.displayBaseBranch || value.baseBranch)
  return displayBaseBranch === value.baseBranch &&
    value.displayBaseBranch === undefined
    ? value
    : { ...value, displayBaseBranch }
}

function branchLabel<T extends { branch: string; displayBranch?: string }>(
  value: T,
  text: FilterText,
): T {
  const displayBranch = text(value.displayBranch || value.branch)
  return displayBranch === value.branch && value.displayBranch === undefined
    ? value
    : { ...value, displayBranch }
}

export function filterGitHubBanner<T extends GitHubBanner>(
  banner: T,
  text: FilterText,
): T {
  return movedBaseLabel(branchLabel(baseLabel(banner, text), text), text)
}

export function filterContinued(
  event: Extract<ChatEvent, { type: 'workspace.continued' }>,
  text: FilterText,
): typeof event {
  return branchLabel(baseLabel(event, text), text)
}

export function filterRepositoryChanged(
  event: Extract<ChatEvent, { type: 'workspace.repository-changed' }>,
  text: FilterText,
): typeof event {
  return branchLabel(baseLabel(event, text), text)
}

function fileLabels(
  paths: readonly string[],
  labels: readonly string[] | undefined,
  text: FilterText,
): readonly string[] | undefined {
  const display = paths.map((path, index) => text(labels?.[index] || path))
  return labels !== undefined ||
    display.some((path, index) => path !== paths[index])
    ? display
    : undefined
}

function localWorkLabels(work: LocalWork, text: FilterText): LocalWork {
  const displayUncommittedFiles = fileLabels(
    work.uncommittedFiles,
    work.displayUncommittedFiles,
    text,
  )
  return displayUncommittedFiles === undefined
    ? work
    : { ...work, displayUncommittedFiles }
}

export function filterContinueResponse(
  response: ContinueWorkspaceResponse,
  text: FilterText,
): ContinueWorkspaceResponse {
  if (response.state !== 'confirmation-required') return response
  return {
    ...baseLabel(response, text),
    localWork: localWorkLabels(response.localWork, text),
  }
}

export function filterRepositoryChangeResponse(
  response: ChangeRepositoryResponse,
  text: FilterText,
): ChangeRepositoryResponse {
  if (response.state !== 'confirmation-required') return response
  const work = response.work
  const displayCarriedFiles = fileLabels(
    work.carriedFiles,
    work.displayCarriedFiles,
    text,
  )
  return {
    ...response,
    work: {
      ...work,
      localWork: localWorkLabels(work.localWork, text),
      ...(displayCarriedFiles === undefined ? {} : { displayCarriedFiles }),
    },
  }
}

function fileEntry(entry: FileEntry, text: FilterText): FileEntry {
  return { ...filterPathLabel(entry, text), name: text(entry.name) }
}

function changedFile<T extends ChangedFile>(file: T, text: FilterText): T {
  const result = filterPathLabel(file, text)
  if (file.previousPath === undefined) return result
  const previousDisplayPath = text(
    file.previousDisplayPath || file.previousPath,
  )
  return previousDisplayPath === file.previousPath &&
    file.previousDisplayPath === undefined
    ? result
    : { ...result, previousDisplayPath }
}

/**
 * Leaves out each skill whose name held a hidden value, because its chip
 * would name a skill that the agent does not have.
 */
function filterSkills(
  skills: readonly AgentSkill[],
  text: FilterText,
): AgentSkill[] {
  return skills.flatMap((skill) =>
    text(skill.name) === skill.name
      ? [{ ...skill, description: text(skill.description) }]
      : [],
  )
}

export function filterTree<T extends FileTreeResponse>(
  tree: T,
  text: FilterText,
): T {
  return {
    ...tree,
    entries: tree.entries.map((entry) => fileEntry(entry, text)),
  }
}

export function filterChanges<T extends ChangesResponse>(
  changes: T,
  text: FilterText,
): T {
  return {
    ...baseLabel(changes, text),
    files: changes.files.map((file) => changedFile(file, text)),
  }
}

export function filterFileResponse(
  file: FileResponse,
  text: FilterText,
): FileResponse {
  return filterPathLabel(file, text)
}

export function filterDiffResponse(
  diff: DiffResponse,
  text: FilterText,
): DiffResponse {
  return baseLabel(filterPathLabel(diff, text), text)
}

export function filterFileReport(
  event: RunnerFileEvent,
  text: FilterText,
): RunnerFileEvent {
  return filterFileFields(event, text) ?? event
}

function filterFileFields(event: RunnerEvent, text: FilterText) {
  if (event.type === 'files.snapshot')
    return { ...event, tree: filterTree(event.tree, text) }
  if (event.type === 'files.changed')
    return {
      ...event,
      delta: {
        ...event.delta,
        changes: event.delta.changes.map((change) =>
          change.operation === 'remove'
            ? change
            : { ...change, entry: fileEntry(change.entry, text) },
        ),
      },
    }
  if (event.type === 'changes.updated')
    return { ...event, changes: filterChanges(event.changes, text) }
  if (event.type === 'changes.changed')
    return {
      ...event,
      delta: {
        ...baseLabel(event.delta, text),
        upserts: event.delta.upserts.map((upsert) => ({
          ...upsert,
          file: changedFile(upsert.file, text),
        })),
      },
    }
}

export function filterRetainedReport(
  event: RetainedReport,
  text: FilterText,
): RetainedReport {
  if (event.type === 'workspace.title')
    return { ...event, name: text(event.name) }
  return {
    ...event,
    start: {
      ...event.start,
      steps: event.start.steps.map((step) => ({
        ...step,
        label: text(step.label),
      })),
    },
  }
}

/** Filter displayed output without changing protocol fields or identities. */
export function filterOutput(
  event: RunnerEvent,
  text: FilterText,
): RunnerEvent {
  if (event.type === 'workspace.title' || event.type === 'start.updated')
    return filterRetainedReport(event, text)
  if (event.type === 'ports.updated')
    return {
      ...event,
      ports: event.ports.map((port) => ({
        ...port,
        name: port.name === null ? null : text(port.name),
        folder: port.folder === null ? null : text(port.folder),
      })),
    }
  if (event.type === 'skills.updated')
    return {
      ...event,
      claude: filterSkills(event.claude, text),
      codex: filterSkills(event.codex, text),
    }
  if (event.type === 'assistant.delta' || event.type === 'assistant.completed')
    return { ...event, text: text(event.text) }
  if (event.type === 'tool.updated')
    return {
      ...event,
      tool: {
        ...event.tool,
        target: text(event.tool.target),
        detail: event.tool.detail === null ? null : text(event.tool.detail),
      },
    }
  if (event.type === 'turn.completed')
    return {
      ...event,
      files: event.files.map((file) => changedFile(file, text)),
    }
  if (event.type === 'turn.failed')
    return {
      ...event,
      error: { ...event.error, message: text(event.error.message) },
    }
  return filterFileFields(event, text) ?? event
}
type RetainedReport = Extract<
  RunnerEvent,
  { type: 'start.updated' | 'workspace.title' }
>
