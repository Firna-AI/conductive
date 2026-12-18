# The sessions and chat guide is too long

- **Severity:** Low. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-18, from the branch `calummoore/voice-recording-chat-input-fovk`.
- **Location:** `src/marketing/docs/sessions-and-chat.md`
- **Reason:** A split changes the public links of the guide's sections, and the dictation change only added one section.

- **Terms:**
  - **Public guide:** a Markdown file in `src/marketing/docs/` that the marketing site shows as a page of its docs.
- **Background:** The guide explains sessions, the chat, and the composer to members. It had 598 lines before the dictation change. The new "Speak a message" section made it 654 lines. The always-on agent rules ask to split a file that passes 300 lines. The repository lint checks the length of code files only, not of Markdown.
- **Problem:** The guide is more than twice the length that the rules allow, so readers and agents must read a very long page.
- **Impact if no action:** The page stays hard to scan, and each new feature makes it longer.
- **Root question:** How does a member find one topic of sessions and chat quickly?
- **Options:**
  - **A.** Keep one page, and add a short list of its sections at the top. The length stays. Effort: Small.
  - **B.** Split the guide into two or three guides, such as sessions, the composer, and the chat. Keep a link from the old section anchors to the new guides. Effort: Medium.
  - **C.** Change nothing. Effort: Small.
- **Left out:** None.
- **Wider fix:** None. No check measures the length of a guide, and a new length check needs the user's approval.
- **Previous examples:** None found.
- **Recommendation:** B. Each guide then covers one topic and stays short.
- **Action:** ask the user, because a split changes the public links of the guide.
