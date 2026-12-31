# Roadmap

Features beyond the port, in the order they are being built. Each is done in
slices (implement, test, browser check, PORTING.md, commit) and ticked off
here when committed. Agreed 2026-12-30.

1. [x] **Mod-author tools.** A JSON schema generated from
       `content/types.ts`, so editors autocomplete and check mods; a
       `pnpm mod check <file>` command running the install checks; a dev
       mode that reloads a mod file when it changes; an in-game dev console
       (spawn a mob or item, jump to a depth).
2. [x] **Quality of life and accessibility.**
   - [x] a message history window (L, or the game menu)
   - [x] auto-explore (E); travel to the stairs (D, U)
   - [x] gamepad support (and arrows/Enter in windows)
   - [x] remappable keys (Settings, Controls)
   - [x] a text-size option (large log and message text)
   - [x] a colour-blind-safe palette for health bars and status colours
3. [x] **Levels as data.** Room types, each depth's traps and plants, and
       boss floor layouts, so a mod can add a room type or move a boss.
       (Done as: floors by depth with boss and shop flags, the specials
       list, and each region's textures, patches, traps and room sizes;
       new room types and layouts come from code mods. Boss arenas stay
       code.)
4. [x] **Hero classes and subclasses as data**, with code mods able to add
       a class.
5. [x] **A language picker**, using text mods: a translation installs like
       any other mod.
6. [x] **A deploy pipeline**, e.g. GitHub Pages from a tag, for a playable
       link. (The push stays the owner's.)
7. [x] **Mods from a link** (`?mod=https://...`), with the same checks and
       the same code warning. Loading from other sites is a deliberate
       security choice; document it.
8. [x] **Optional save sync** through a file the player picks (File System
       Access API), building on save export.
9. [x] **Replays and shareable runs.** Record inputs with the seed for a
       small replay file: watch a run, share a death, a daily seeded
       challenge with a local best, and exact bug reproduction.

   - [x] Recording, watching, saving and loading replay files.
   - [x] The daily seeded challenge with a local best.

## Second round

Suggested 2026-12-30, once the first nine were done; items 4 and 5 were
chosen first. The rest are candidates, not yet agreed.

1. [ ] **Play-test on a real phone** once deployed: touch, window sizes and
       the replay bar have been checked in desktop Chrome only.
2. [ ] **Cleanups:** the occasional `Ghost.test` stall (its rat-killing loop
       on an unlucky floor), and splitting the bundle to clear Vite's
       chunk-size warning.
3. [ ] **Replays as bug reports:** a "Report a bug" that saves the run's
       replay with the console's errors.
4. [x] **A complete code-mod example:** a monster with an AI of its own
       (`examples/mods/shades.js`), proving out and documenting the code-mod
       API end to end (MODDING.md, "A monster with its own AI").
5. [x] **More content:** a mod pack with a new kind of floor
       (`examples/mods/hollows.js`, MODDING.md "A floor of its own"). A
       complete translation is still to do: `italiano.json` is a sample.

Asked for after play-testing (2026-12-30), done:

- [x] The game's music no longer plays on under the title's.
- [x] About says it is a port; the title shows the port's version.
- [x] A held step key walks on; A strikes the nearest enemy.
- [x] Code mods in TypeScript (`pnpm mod build`, MODDING.md).
