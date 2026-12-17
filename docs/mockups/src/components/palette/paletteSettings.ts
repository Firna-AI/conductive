import {
  Bot,
  FolderGit2,
  Keyboard,
  KeyRound,
  Laptop,
  LogIn,
  Server,
  Settings2,
  SlidersHorizontal,
  SquareSlash,
  Star,
  Users,
} from 'lucide-react'
import { orgs } from '../../fixtures/orgs'
import { paths } from '../../paths'
import { icon, type Command } from './paletteCommands'

/** The tabs of the settings of Acme. */
export const orgSettings: readonly Command[] = [
  {
    label: 'General',
    lead: icon(Settings2),
    words: ['name', 'initials', 'delete org', 'leave org'],
    to: paths.orgSettings,
  },
  {
    label: 'Repositories',
    lead: icon(FolderGit2),
    words: ['github'],
    to: paths.repositories,
    shortcut: 'repositories-settings',
  },
  {
    label: 'Cloud computer',
    lead: icon(Server),
    words: ['install', 'startup script', 'env', 'build', 'sandbox'],
    to: paths.cloudComputer,
  },
  {
    label: 'Agents',
    lead: icon(Bot),
    words: ['claude', 'codex', 'org login', 'api key', 'endpoint'],
    to: paths.orgAgents,
  },
  {
    label: 'Skills',
    lead: icon(SquareSlash),
    words: ['skills repository', 'rules', 'agents.md', 'trust'],
    to: paths.orgSkills,
  },
  {
    label: 'Secrets',
    lead: icon(KeyRound),
    words: ['reveal', 'approve', 'token', 'password'],
    to: paths.secrets,
  },
  {
    label: 'Members',
    lead: icon(Users),
    words: ['invite', 'admin', 'role'],
    to: paths.members,
  },
]

/** The name of the group of the settings of the current org. */
export const orgSettingsLabel = `${orgs.acme.name} settings`

/** The This Mac tab, which only the Mac app has. */
const thisMacSetting: Command = {
  label: 'This Mac',
  lead: icon(Laptop),
  words: ['device', 'always allow', 'commands'],
  to: paths.thisMac,
}

/** GitHub, which follows Sign-in on the General tab, then Agents, its own tab. */
const generalSettings: readonly Command[] = [
  {
    label: 'GitHub',
    lead: { kind: 'github' },
    words: ['github app', 'install'],
    to: paths.account,
  },
  {
    label: 'Agents',
    lead: icon(Bot),
    words: ['claude', 'codex', 'login', 'api key', 'token'],
    to: paths.accountAgents,
  },
]

/**
 * The Keyboard shortcuts tab of the account, which ⌥⌘/ opens: the page of
 * the Mac app, or of a browser.
 */
function shortcutsSetting(mac: boolean): Command {
  return {
    label: 'Keyboard shortcuts',
    lead: icon(Keyboard),
    words: ['keys', 'hotkeys', 'keybindings'],
    to: mac ? paths.macShortcuts : paths.accountShortcuts,
    shortcut: 'keyboard-shortcuts',
  }
}

/**
 * The sections of Account settings, which every org shares, in the order
 * of its tabs. Favourites comes before New workspaces, as the Preferences
 * tab holds them, and "favorites" finds it too. Keyboard shortcuts follows
 * New workspaces, and the Mac app adds the This Mac tab last.
 */
export function accountSettings(place: { mac?: boolean }): Command[] {
  const mac = place.mac ?? false
  return [
    {
      label: 'Sign-in',
      lead: icon(LogIn),
      words: ['sign out', 'account'],
      to: paths.account,
    },
    ...generalSettings,
    {
      label: 'Favourites',
      lead: icon(Star),
      words: ['favorites', 'model menu'],
      to: paths.accountPreferences,
    },
    {
      label: 'New workspaces',
      lead: icon(SlidersHorizontal),
      words: ['model', 'effort', 'default'],
      to: paths.accountPreferences,
    },
    shortcutsSetting(mac),
    ...(mac ? [thisMacSetting] : []),
  ]
}
