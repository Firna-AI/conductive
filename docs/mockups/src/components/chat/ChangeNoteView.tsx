import { people, type PersonKey } from '../../fixtures/members'
import { CapabilityChangeLine } from '../../../../../src/ui/components/chat/CapabilityChangeLine'
import { RepositoryChangedLine } from '../../../../../src/ui/components/chat/RepositoryChangedLine'
import { continuedLine } from '../../entries/components/chat/ContinuedLine.mockup'
import { linkText } from '../../entries/components/chat/MessageText.mockup'
import { targetChangedLine } from '../../entries/components/chat/TargetChangedLine.mockup'
import { defined } from '../../defined'
import { useOutsideHref } from '../common/ScreenLink'
import type { SingleItem } from './groupItems'

/** A note of the app about a change of the workspace, which no turn owns. */
export type ChangeNoteItem = Extract<
  SingleItem,
  {
    kind:
      | 'continued'
      | 'repository-changed'
      | 'capabilities-changed'
      | 'target-changed'
  }
>

type TargetItem = Extract<ChangeNoteItem, { kind: 'target-changed' }>

/** The member who made a change: "You" for the viewer, else the name. */
function whoOf(by: PersonKey, viewer: PersonKey): string {
  return by === viewer ? 'You' : people[by].name
}

type GitHubSource = Extract<TargetItem['source'], { kind: 'github' }>

/** The note of a new base on GitHub, with the link to its pull request. */
function GitHubNote(props: { item: TargetItem; source: GitHubSource }) {
  const { item, source } = props
  const href = useOutsideHref(source.url)
  return (
    <targetChangedLine.Component
      moklyInstance={item.id}
      source={{ kind: 'github', number: source.number, ...defined({ href }) }}
      target={item.target}
    />
  )
}

/**
 * The note of a new target branch. A call names the session of the agent
 * with its chip, as the line of a wake does. A change on GitHub links the
 * pull request.
 */
function TargetNote(props: { item: TargetItem; viewer: PersonKey }) {
  const { item, viewer } = props
  const { source } = item
  return source.kind === 'github' ? (
    <GitHubNote item={item} source={source} />
  ) : (
    <targetChangedLine.Component
      moklyInstance={item.id}
      session={
        <linkText.Component
          href={source.session}
          moklyInstance={`${item.id}-session`}
        />
      }
      source={{ kind: 'call', who: whoOf(source.by, viewer) }}
      target={item.target}
    />
  )
}

/**
 * The note of Continue, of a repository change, of a change of the
 * capabilities, or of a new target branch. Each note says "You" to the
 * member who made the change.
 */
export function ChangeNoteView(props: {
  item: ChangeNoteItem
  viewer: PersonKey
}) {
  const { item, viewer } = props
  switch (item.kind) {
    case 'continued':
      return (
        <continuedLine.Component
          base={item.base}
          branch={item.branch}
          moklyInstance="continued-line"
          who={whoOf(item.by, viewer)}
        />
      )
    case 'repository-changed':
      return (
        <RepositoryChangedLine
          branch={item.branch}
          repository={item.repository}
          who={whoOf(item.by, viewer)}
        />
      )
    case 'capabilities-changed':
      return (
        <CapabilityChangeLine
          changes={item.changes}
          who={whoOf(item.by, viewer)}
        />
      )
    case 'target-changed':
      return <TargetNote item={item} viewer={viewer} />
  }
}
