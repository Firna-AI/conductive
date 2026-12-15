#!/usr/bin/python3
"""Remove the agent notes that Instabox writes into the home folder.

Instabox writes ~/AGENTS.md, ~/README.md, and ~/MACHINE.md for each new
machine and at each cold start. It also links ~/.claude/CLAUDE.md and
~/.codex/AGENTS.md to the notes. The runner reads ~/.codex/AGENTS.md as the
member's own rules, so the notes would reach every agent. This script
removes only a file that holds the provider's text and a link that points to
the provider's notes. A file that a person wrote stays.
"""

import os
import stat

HOME = "/data/home"
NOTES = {
    "AGENTS.md": "# Agent notes\n",
    "MACHINE.md": "# This machine\n",
    "README.md": "# instabox sandbox\n",
}
LINKS = (".claude/CLAUDE.md", ".codex/AGENTS.md")
LINK_TARGETS = ("/data/home/AGENTS.md", "/home/user/AGENTS.md", "../AGENTS.md")


def provider_note(path, heading):
    try:
        descriptor = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    except OSError:
        return False
    try:
        if not stat.S_ISREG(os.fstat(descriptor).st_mode):
            return False
        text = os.read(descriptor, 65536).decode("utf-8", "replace")
    finally:
        os.close(descriptor)
    return text.startswith(heading) and "instabox" in text.lower()


def main():
    for name, heading in NOTES.items():
        path = os.path.join(HOME, name)
        if provider_note(path, heading):
            os.unlink(path)
    for name in LINKS:
        path = os.path.join(HOME, name)
        if os.path.islink(path) and os.readlink(path) in LINK_TARGETS:
            os.unlink(path)
            try:
                os.rmdir(os.path.dirname(path))
            except OSError:
                pass


if __name__ == "__main__":
    main()
