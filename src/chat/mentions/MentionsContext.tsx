import {
  createContext,
  useCallback,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import type { FileEntry } from '../../shared/generated/FileEntry'
import type { LineRange } from '../../shared/line-target'
import type { SkillIdentity } from '../../shared/skills'
import type { ChatPictures } from '../../files/page/picture-reads'
import { mentionable } from './mention-rows'
import type { MentionSkills, SkillsStore } from './mention-skills'

/**
 * What the chat reads of the kept files of the workspace: the store of the
 * Files screens fits it. `tree` is null until a tree loads.
 */
export interface MentionFilesSnapshot {
  tree: {
    entries: ReadonlyMap<string, FileEntry>
    /**
     * The entries that the report of the tree leaves out, or absent while
     * the count is unknown, as the tree of the Files screens gives it.
     */
    omittedEntryCount?: number
  } | null
  /** Why the tree did not load, while no tree shows. */
  treeError: unknown
  /** The cloud computer could not read the files. */
  treeUnavailable: boolean
}

/** The kept files, as a store that the chat follows. */
interface MentionFiles {
  subscribe: (listener: () => void) => () => void
  getSnapshot: () => MentionFilesSnapshot
}

/** The skill tabs that a press on a skill chip opens. */
export interface SkillTabs {
  /**
   * Opens the skill tab of a skill, as a press on a skill chip does: in the
   * temporary tab when the skill has no tab, as `Temporary tabs` says.
   */
  open: (skill: SkillIdentity) => void
  /** The address of the skill tab of a skill, for a link. */
  href: (skill: SkillIdentity) => string
}

/**
 * The files and folders that the composer of a workspace chat can mention,
 * the skills that it can name after `/`, and what a press on a chip does.
 * The shell gives them. Each function stays the same while the workspace
 * shows.
 */
export interface ChatMentions {
  files: MentionFiles
  /** The latest skill lists of the workspace, as `MentionSkills` says. */
  skills: SkillsStore
  /**
   * The skill tabs that a press on a skill chip opens. Without them, a
   * skill chip opens nothing.
   */
  skillTabs?: SkillTabs
  /** Reads pictures only while the sandbox runs. Never starts or resumes it. */
  pictures?: ChatPictures
  /**
   * Opens a file, as a press on the file in All files does. With `lines`,
   * the file opens as text with the lines in view and marked.
   */
  openFile: (path: string, lines?: LineRange) => void
  /** Shows All files with the folder open. */
  showFolder: (path: string) => void
  /** The address of the page that a chip opens, for a link. */
  href: (entry: FileEntry, lines?: LineRange) => string
}

/**
 * A file or a folder of the tree, as a mention names it: its path inside
 * the repository, without the final `/` of a folder.
 */
export interface MentionTarget {
  path: string
  folder: boolean
}

/**
 * The tree as the list of `@` and the chips find it: still loading, not
 * available, or ready with its entries. A `limited` tree leaves out entries
 * that its report omits, so a file of the branch can have no entry.
 */
export type MentionTree =
  | { state: 'loading' }
  | { state: 'unavailable' }
  | {
      state: 'ready'
      entries: ReadonlyMap<string, FileEntry>
      limited: boolean
    }

const loading: MentionTree = { state: 'loading' }
const unavailable: MentionTree = { state: 'unavailable' }

/** The ready tree of each tree of the files, so a reader keeps one value. */
const readyTrees = new WeakMap<object, MentionTree>()

/**
 * The tree of a snapshot. A saved tree that is marked unavailable still
 * shows. The value stays the same while the tree stays the same, so a
 * change of another part of the files, such as an open folder, draws no
 * message again. A tree is limited only while its count of omitted entries
 * is above zero. An unknown count, as from an older runner, is no limit.
 */
function treeOf(snapshot: MentionFilesSnapshot): MentionTree {
  const { tree } = snapshot
  if (tree && (tree.entries.size > 0 || !snapshot.treeUnavailable)) {
    const known = readyTrees.get(tree)
    if (known) return known
    const ready: MentionTree = {
      state: 'ready',
      entries: tree.entries,
      limited: (tree.omittedEntryCount ?? 0) > 0,
    }
    readyTrees.set(tree, ready)
    return ready
  }
  if (snapshot.treeUnavailable || snapshot.treeError) return unavailable
  return loading
}

const MentionsContext = createContext<ChatMentions | null>(null)

const FolderContext = createContext<string | null>(null)

/**
 * Gives the composer and the messages inside it the files of the workspace,
 * and `root`, the folder of its repository in the cloud computer, when the
 * chat knows it.
 */
export function MentionsProvider(props: {
  value: ChatMentions | null
  root?: string | null
  children: ReactNode
}) {
  return (
    <MentionsContext.Provider value={props.value}>
      <FolderContext.Provider value={props.root ?? null}>
        {props.children}
      </FolderContext.Provider>
    </MentionsContext.Provider>
  )
}

/**
 * The folder of the repository in the cloud computer, or null. An answer
 * reads a path under it as a file of the tree.
 */
export function useRepositoryFolder(): string | null {
  return useContext(FolderContext)
}

/** The mentions of the chat, or null where no file can be mentioned. */
export function useChatMentions(): ChatMentions | null {
  return useContext(MentionsContext)
}

function followNothing(): () => void {
  return () => undefined
}

/**
 * The tree of `files` as the list of `@` finds it, or null without files.
 * The value changes only when the tree changes, as `treeOf` says. A part
 * outside the chat reads it too, such as the row menu of the Files panel.
 */
export function useFilesMentionTree(
  files: MentionFiles | null,
): MentionTree | null {
  const read = useCallback(
    () => (files ? treeOf(files.getSnapshot()) : null),
    [files],
  )
  return useSyncExternalStore(files?.subscribe ?? followNothing, read, read)
}

/**
 * The tree that the chat follows now, or null without mentions. A reader
 * that `follows` nothing, such as an answer, gets null and follows no
 * change.
 */
export function useMentionTree(follows = true): MentionTree | null {
  const mentions = useChatMentions()
  return useFilesMentionTree(follows ? (mentions?.files ?? null) : null)
}

/**
 * The skill lists that the chat follows now, or null without mentions. A
 * reader that `follows` nothing, such as an answer, gets null and follows
 * no change.
 */
export function useMentionSkills(follows = true): MentionSkills | null {
  const mentions = useChatMentions()
  const skills = follows ? (mentions?.skills ?? null) : null
  const read = useCallback(() => skills?.getSnapshot() ?? null, [skills])
  return useSyncExternalStore(skills?.subscribe ?? followNothing, read, read)
}

/**
 * Finds the entry of the tree that a mention names: a folder or a file, as
 * the mention says. Only an entry that the list offers counts.
 */
export function findMentioned(
  tree: MentionTree,
  path: string,
  folder: boolean,
): FileEntry | undefined {
  if (tree.state !== 'ready') return undefined
  const entry = tree.entries.get(path)
  if (!entry || (entry.kind === 'directory') !== folder) return undefined
  return mentionable(entry) ? entry : undefined
}

/**
 * Whether the tree lists a file at `path` that `findMentioned` refuses,
 * such as a file whose label hides a secret value. The chat names such a
 * file nowhere, also not as a picture.
 */
export function refusesFile(tree: MentionTree, path: string): boolean {
  if (tree.state !== 'ready') return false
  const entry = tree.entries.get(path)
  return entry?.kind === 'file' && !mentionable(entry)
}
