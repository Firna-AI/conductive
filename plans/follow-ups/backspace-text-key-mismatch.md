# The recorder accepts plain ⌫ as a shortcut

- **Severity:** Low. **Likelihood:** Rare. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-09, from the audit of branch `calummoore/move-mockup-rationale-into-descriptions-psci`, which moved the mockup rationales into the descriptions and checked each moved sentence against the protocol docs.
- **Location:** `docs/protocol/keyboard-shortcuts-fixed-keys.md:66-67`, `src/shared/shortcut-fixed.ts:13-29` and `:45-50`, `src/shell/account/shortcuts/use-shortcut-editor.ts:108`, `src/shell/account/shortcuts/fixed-rows.ts:199`.
- **Reason:** The protocol doc and the code were both on `main` before that branch, and only the user decides which side is right.

- **Terms:**
  - **Fixed key:** a key that no person can give to a command, such as the send key. `docs/protocol/keyboard-shortcuts.md:50-51` defines it.
  - **Text key:** a key that the text fields of a system use to edit or to move in text, such as ⌘C or ⌥←. Each text key is a fixed key.
  - **Recorder:** the control of the Keyboard shortcuts tab that records a new key for a command.
- **Background:**
  - `docs/protocol/keyboard-shortcuts-fixed-keys.md:66-67` says: "Each other key that edits or moves in text is a text key too." So plain ⌫ and plain ⌦ are text keys, and so fixed keys.
  - The Text group of the tab says the same to the user: "These shortcuts are fixed, and so are the other keys that edit or move in text." (`src/shell/account/shortcuts/fixed-rows.ts:199`, and the mockups at `docs/mockups/src/fixtures/fixedShortcuts.ts:271`).
  - The code fixes plain arrows, Home, End, Space, Enter, and Escape in `common` (`src/shared/shortcut-fixed.ts:13-29`), and ⌫ and ⌦ only with a modifier, such as ⌘⌫.
  - The recorder refuses only fixed keys (`src/shell/account/shortcuts/use-shortcut-editor.ts:108`), and the Worker reads saves with the same list (`src/shared/shortcut-read.ts:47-53`). So a person can record plain ⌫.
  - An agent call of 10 November 2026 gave the recorder a Remove button in place of Backspace, so that a person could still record ⌫. Two mockup texts said so until 2026-12-09.
- **Problem:** The protocol doc and the Text group make plain ⌫ and ⌦ fixed keys, but the recorder and the Worker accept them as shortcuts.
- **Impact if no action:** The tab tells the user that the keys that edit text are fixed, and then records plain ⌫. A key without ⌘, Ctrl, or Alt runs its command only outside text fields (`docs/protocol/keyboard-shortcuts.md:175`), so the key does not delete text and run a command at the same time.
- **Root question:** May a person record plain ⌫ or plain ⌦ as a shortcut?
- **Options:**
  - **A.** Keep the code. Change the doc so that plain ⌫ and plain ⌦ are not text keys, and change the Text group note in `fixed-rows.ts:199`, in `fixedShortcuts.ts:271`, and in the description of `docs/mockups/src/entries/mac-app/shortcuts/index.mockup.tsx`. Effort: Small.
  - **B.** Keep the doc. Add plain ⌫ and plain ⌦ to `common` in `src/shared/shortcut-fixed.ts`. A saved shortcut of such a key then drops out, by the rule that `docs/protocol/keyboard-shortcuts.md:257-259` gives and `src/shared/shortcut-read.ts:86-95` applies. Effort: Small.
- **Left out:** A rule that accepts plain ⌫ only in some hosts: the doc gives each keyboard one list of fixed keys in every host, so that one change applies everywhere.
- **Wider fix:** None. The documentation skill already asks the doc and the code to agree.
- **Previous examples:** None found.
- **Related:** `plans/follow-ups/shortcut-keys-in-the-mac-app.md`, `plans/follow-ups/shortcut-keys-in-each-browser.md`, and `plans/follow-ups/fixed-rows-one-list.md`: each one changes the fixed list, the text keys, or the Text group note, so the answer here sets words that they also use.
- **Recommendation:** B. The protocol doc and the words of the tab already make these keys fixed, and the agent call that kept ⌫ open was not a user decision.
- **Action:** decide after merge, because the doc and the code disagree, and only the user decides which side is right.
