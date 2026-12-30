# Roadmap

Features beyond the port, in the order they are being built. Each is done in
slices (implement, test, browser check, PORTING.md, commit) and ticked off
here when committed. Agreed 2026-12-30.

1. [ ] **Mod-author tools.** A JSON schema generated from
       `content/types.ts`, so editors autocomplete and check mods; a
       `pnpm mod check <file>` command running the install checks; a dev
       mode that reloads a mod file when it changes; an in-game dev console
       (spawn a mob or item, jump to a depth).
2. [ ] **Quality of life and accessibility.** Auto-explore; travel to the
       stairs or a seen spot; a message history window; gamepad support;
       remappable keys; a text-size option; a colour-blind-safe palette for
       health bars and status colours.
3. [ ] **Levels as data.** Room types, each depth's traps and plants, and
       boss floor layouts, so a mod can add a room type or move a boss.
4. [ ] **Hero classes and subclasses as data**, with code mods able to add
       a class.
5. [ ] **A language picker**, using text mods: a translation installs like
       any other mod.
6. [ ] **A deploy pipeline**, e.g. GitHub Pages from a tag, for a playable
       link. (The push stays the owner's.)
7. [ ] **Mods from a link** (`?mod=https://...`), with the same checks and
       the same code warning. Loading from other sites is a deliberate
       security choice; document it.
8. [ ] **Optional save sync** through a file the player picks (File System
       Access API), building on save export.
9. [ ] **Replays and shareable runs.** Record inputs with the seed for a
       small replay file: watch a run, share a death, a daily seeded
       challenge with a local best, and exact bug reproduction.
