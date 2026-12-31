# Modding

Pixel Dungeon Web loads mods that players install from the title screen
(settings, **Mods**, **Install mod**). A mod changes the game's content -- its
monsters, what spawns where, loot, items, sprites and text -- or, with code,
adds behaviour of its own.

Two examples live in [`examples/mods/`](examples/mods): `tough-gnolls.json`
(data only) and `wisps.js` (a code mod). Both are kept working by the tests.

## Tools for writing mods

- **A schema.** [`mod.schema.json`](src/pixeldungeon/content/mod.schema.json)
  describes a mod file; name it in `"$schema"` and editors that read JSON
  schemas (VS Code among them) autocomplete and check the file as you type.
  The game serves it at `/mod.schema.json` too. It is generated from the
  game's own types (`pnpm mod:schema`), and the game checks every mod with it
  on install, so a misspelt key is refused -- `mobs.Rat has no "hpp" (did you
mean "hp"?)` -- rather than ignored.
- **`pnpm mod check <file>...`** runs the checks installing does, from the
  command line, and exits non-zero if a file fails. A `.js` mod is imported,
  so its code runs: check only code you trust. A `.ts` mod is compiled
  first, then checked as its `.js` would be.
- **`pnpm mod build <file.ts>...`** checks a TypeScript mod and writes the
  `.js` players install beside it (see "Code mods in TypeScript").
- **Live reload.** Run `pnpm dev` and open the game with
  `?devmods=my-mod.json` (several: `?devmods=a.json,b.js,c.ts`; a `.ts`
  one is served compiled). The files come
  from `examples/mods`, or the folder in `PD_MODS_DIR`
  (`PD_MODS_DIR=~/my-mods pnpm dev`). They go over the installed mods
  without being installed, and each time you save one the content is laid
  out again from the start: new monsters and items use the change at once,
  while those already on the floor or in the pack keep what they were made
  with (`depth <n>` or Alt+R builds a fresh floor). A problem is printed in
  the dev console and the game log. Saves do not record dev mods, but a save
  that needs a mod loads while that mod is a dev mod.
- **The dev console** (`pnpm dev` only; the backquote key opens it):
  `spawn <mob> [n]`, `give <item> [n]`, `depth <n>`, `heal`, `find <text>`,
  `reload`, `mods`. Ids may be short: `spawn Gnoll`, `give Sword`,
  `spawn Wisp` for `wisps:Wisp`.

## Data mods (`.json`)

```json
{
  "format": "pixel-dungeon-web-mod",
  "id": "my-mod",
  "name": "My mod",
  "description": "Optional.",
  "mobs": {},
  "spawns": {},
  "loot": {},
  "items": {},
  "sprites": {},
  "strings": {},
  "levels": {},
  "heroClasses": {},
  "subclasses": {},
  "images": {}
}
```

`id` is lower case letters, digits and dashes; it is the namespace of what the
mod adds. Every section is optional, and every entry names only what it
changes. Installing checks the whole mod -- every class, buff, mob, item,
image and key it names must exist, and its numbers must be numbers -- and
refuses it with a sentence saying what is wrong.

The game's own content, which a mod changes, is in
[`src/pixeldungeon/content/`](src/pixeldungeon/content): read those files for
every id, field and default.

| Section       | Keys                                         | Defaults in  |
| ------------- | -------------------------------------------- | ------------ |
| `mobs`        | mob ids: `Gnoll`, `Yog.Larva`                | `mobs.ts`    |
| `spawns`      | `depths`, `otherwise`, `rareOneIn`, `rare`   | `spawns.ts`  |
| `loot`        | categories: `WEAPON`, `POTION`, ...          | `loot.ts`    |
| `items`       | class paths: `items.weapon.melee.Sword`      | `items.ts`   |
| `sprites`     | class paths: `sprites.RatSprite`             | `sprites.ts` |
| `strings`     | text keys: `windows.WndSettings.TXT_MUSIC`   | `text.ts`    |
| `levels`      | `floors`, `below`, `specials`, `regions`     | `levels.ts`  |
| `heroClasses` | class ids: `WARRIOR`, `my-mod:Knight`        | `heroes.ts`  |
| `subclasses`  | subclass ids: `GLADIATOR`, `my-mod:Paladin`  | `heroes.ts`  |
| `images`      | `my-mod:name.png`, as PNG/WebP/GIF data URLs | --           |

### New monsters

A mob id in the mod's namespace (`my-mod:Slime`) is a new monster. It needs a
`name`, `hp` and a look: an upstream `sprite` (`sprites.RatSprite`), or a
`look` of its own -- a texture (a mod image will do), the frame size, and
`idle`, `run`, `attack` and `die` animations (`zap` for a ranged one). What it
does comes from a small library of behaviours:

- `ai`: `"melee"` (the default) or `"ranged"`, with a `bolt`: a style
  (`shadow`, `fire`, `poison`, ...) and a damage range;
- `fleeBelow`: runs once its health falls below this share of its maximum;
- `onHit`: buffs its hits lay (`actors.buffs.Poison`), each with an optional
  `chance` and `duration`.

Put it in `spawns` to meet it in the dungeon.

### Levels

`levels` says what each floor is and what fills it:

- `floors`, by depth: the level class (`levels.SewerBossLevel`, or a code
  mod's), and whether it is a `boss` floor (locked stairs, no level
  feelings, no Lloyd's Beacon) or has a `shop`. A depth named is replaced
  whole. `below` is the level for any depth not listed (a dead end).
- `specials`: the special rooms levels roll, replaced whole. Upstream's
  fourteen are in `levels.ts`; a code mod's room (see below) goes here too.
- `regions`, by level class: `tiles` and `waterTiles` (a game sheet or a mod
  image), `water` and `grass` patches (`fill` from 0 to 1, `feelingFill` on
  a level with that feeling, `smooth` passes), `traps` by weight (`toxic`,
  `fire`, `paralytic`, `poison`, `alarm`, `lightning`, `gripping`,
  `summoning`; a kind left out keeps its weight), and `rooms`, the smallest
  and largest room size. Fields named replace.

A boss floor places whatever `spawns` gives for its depth, so moving a boss
takes both: [`early-goo.json`](examples/mods/early-goo.json) puts Goo on
depth 3. Some code still counts depths as upstream does (a laboratory on
every chapter's second floor; more monsters deeper in a chapter); moving
floors leaves that as it is. How a level is laid out -- its rooms, a boss's
arena -- is code: a new layout is a code mod's level class (see "A floor
of its own", below).

### Hero classes

`heroClasses` changes upstream's four (`WARRIOR`, `MAGE`, `ROGUE`,
`HUNTRESS`) or adds one in the mod's namespace, which the start screen
shows after them. A class has:

- `title` and `perks`: the game's text keys, or the words themselves;
- `sprite` (a hero sheet: `warrior.png`, or a mod image laid out the same),
  `avatar` (0 to 3, upstream's portraits) and `icon` (an upstream class's);
- its kit: `str` and `hp` on top of the hero's, `armor`, `weapon`, a
  `ring` (with `upgrade`), `items` for the backpack (with `quantity`), the
  `quickslot` (one of its items; a stackable one fills the slot with
  whatever of its kind the hero carries), and `known` items;
- `classArmor`, what the Armor Kit makes (the only class armour it may
  wear), and its two `subclasses`, as the Tome of Mastery offers them;
- `mastery` and `unlockedBy`, badges (a class without `mastery` never
  starts with a tome, and always gets Tengu's);
- `traits`, what sets it apart in play: `eatHeals`, `eatRecharges`,
  `throwsBadly`, `wands`, `slowHunger`, `evasive`, `ringTouch`,
  `throwsWeapons`, `keenEyed`, `marksman`, `dewHeals`, `senses` (see
  `HERO_TRAITS` in [`types.ts`](src/pixeldungeon/content/types.ts)).

A new class needs a `title`, `sprite`, `weapon`, `classArmor` and
`subclasses`; it starts with cloth armour, food and a key ring unless it
says otherwise, and saves to its own files. Upstream's class badges
(first boss, victory, mastery) are upstream's four classes' own; a new
class earns the rest. [`knight.json`](examples/mods/knight.json) adds one.

`subclasses` changes a subclass's `title` and `desc`, or adds one. What
upstream's subclasses do is code, keyed by name, so it follows them to
whichever class takes them. A new subclass does what its `buff` does: a
buff class a code mod registers, which the hero gets on choosing it.

### Text and translations

`strings` replaces the game's text by key. A replacement must keep the
original's `%s` and `%d` placeholders, in the same order.

A translation is a mod of nothing but strings that names its `language`, in
its own words:

```json
{
  "format": "pixel-dungeon-web-mod",
  "id": "italiano",
  "name": "Italiano",
  "language": "Italiano",
  "strings": { "scenes.TitleScene.TXT_PLAY": "Gioca" }
}
```

Installed and on, it is offered under **Language** in the title screen's
settings, and its text shows only while it is the language chosen (the
choice is kept); other mods' text shows either way, beneath it. A key it
leaves out stays in English, so a translation can be partial
([`italiano.json`](examples/mods/italiano.json) is).

The game's fonts are pixel fonts of ASCII. Text with accents and the like
is drawn without them (_città_ as _citta_, _ß_ as _ss_, curly quotes as
straight ones); a mod whose text has a character that cannot be drawn even
so (Cyrillic, Greek, CJK) is refused, naming it. Buttons do not grow, so keep
labels about as long as the English ones.

## Code mods (`.js`)

A behaviour the library cannot express -- a new AI, an item that does
something new -- takes code. A code mod is an ES module:

```js
export const mod = {
  id: 'wisps',
  name: 'Wisps',
  mobs: { 'wisps:Wisp': { name: 'wisp', hp: 6, sprite: 'sprites.BatSprite' } },
  spawns: {
    depths: {
      1: [
        [1, 'Rat'],
        [1, 'wisps:Wisp'],
      ],
    },
  },
}

export function register(api) {
  class Wisp extends api.classes.Mob {
    constructor() {
      super()
      this.useDef('wisps:Wisp') // its numbers and text, from the entry above
    }
  }
  api.registerClass('wisps:Wisp', Wisp)
}
```

`mod` holds what a JSON mod would, less `format`. `register(api)` runs before
that data is checked and applied, so the data can name the classes it
registers; a mob entry whose id is a registered class spawns as that class.
`api` (see [`ModApi.ts`](src/pixeldungeon/content/ModApi.ts)) offers:

- `registerClass(name, ctor)`, for names in the mod's namespace only, so the
  content and saves can find the class;
- `registerRoom(name, paint)`: a room type in the mod's namespace, painted by
  `paint(level, room)`. List it in `levels.specials` and levels roll it
  ([`ponds.js`](examples/mods/ponds.js));
- `classes`: `Actor`, `Char`, `Mob`, `DataMob`, `Item`, `Buff`, `CharSprite`,
  `MobSprite`, `DataMobSprite`, `Level`, `RegularLevel`, `Room`,
  `ClassArmor`, `Hero`. A level class of the mod's own extends
  `RegularLevel` (or `Level`), is registered with `registerClass`, and is
  named in `levels.floors`; a subclass's behaviour is a `Buff` named in its
  `buff`; a class armour of its own extends `ClassArmor`;
- `game`: `Dungeon`, `Level`, `Painter`, `HeroClasses` (its `has` tells a
  hero's traits), `Terrain`, `GLog`, `Random`, `Content`, `Strings`, `text`,
  `Ballistica` (where a bolt stops), `Patch` (cave-like patches),
  `Bestiary` (a monster for a depth), `Generator` (a random item) and
  `BuffIndicator` (buff icons);
- `effects`: `appear(ch, cell)` (a blink), `CellEmitter` and `Speck`.

Draw from `Random`, never `Math.random`: a seeded run, and its replay, then
plays the same with your mod as without.

A mod's own text can be keyed under its id (`"shades:Shade.blink"`) in its
`strings`, for its code to read with `text()`; a translation may give those
keys too, so it reaches the mod's words as well as the game's.

### A monster with its own AI

[`shades.js`](examples/mods/shades.js) is a monster that data alone could
not make: a shade that casts from afar and blinks away when the hero
closes in, then backs off to gather itself once it is out of blinks. Read
it top to bottom; it shows each part:

- **Data first.** Its numbers, its cold bolt (`ai: "ranged"`, `bolt`), and
  what its hits do (`onHit`) are its entry, as a JSON mod's would be.
  Numbers its code reads go in `params` (`this.param('blinks')`). Its class
  extends `DataMob`, so the entry still applies.
- **AI states.** A state is an object with `act(enemyInFOV, justAlerted)`,
  which spends the mob's time and returns `true` (or `false` while an
  animation plays), and `status()`. Replacing `this.HUNTING` changes every
  way into hunting at once. A state of the mob's own is added with
  `this.addState(tag, state)`, so a save names it and a load gives it
  back; without that, a reload would wake the mob asleep.
- **Saved fields.** `storeInBundle` and `restoreFromBundle` keep what the
  class adds (its blinks), calling `super` first.
- **A buff of its own.** `Frostbite` extends `Buff`: `act()` each turn,
  `icon()`, `toString()`, its own saved fields, and `onDeath()`, which says
  how the hero died when it kills him. Registered, the data's `onHit` can
  lay it, with its duration through `set()`.
- **Its own text**, under `shades:`.

### A floor of its own

[`hollows.js`](examples/mods/hollows.js) is a mod pack: a new kind of floor
(flooded caverns on depths 3 and 4), the crab that lives there (data only),
and the spawns. Its level class extends `Level` and gives:

- `build()`: the layout. It grows a cave with `Patch`, keeps its largest
  part, and puts the stairs far apart. Returning `false` asks for another
  try, so it can be picky.
- `decorate()`, `createMobs()` (from `Bestiary`, so `spawns` still rules)
  and `createItems()`. Drop everything in `this.itemsToSpawn`: the food,
  strength potions and upgrade scrolls each floor owes the run.
- `randomRespawnCell()`: where monsters come later (not by the stairs).
- Its region, in data: tiles, water, grass and trap weights, read by its
  code through `this.region()`.

Listed in `levels.floors`, it is built for those depths; seeded like
the rest, the same seed gives the same caves. What upstream's own floors
do on those depths is gone with them: a sewer floor's quest giver who had
not come by depth 2 does not come.

**A code mod is not sandboxed.** Its code runs on the page with the same
access as the game: it could read or change saves, or anything else the page
can reach. So nothing in it runs until the player has read a warning saying
so and chosen **Install and run it**; the Mods window marks it "(code)".

## Code mods in TypeScript

A code mod can be written in TypeScript, typed against the game itself, and
built to the `.js` players install. The game installs only `.js`: a `.ts`
file is the author's source.

[`examples/mods/packrats.ts`](examples/mods/packrats.ts) is one: rats that
call the rest of the pack when one is struck.

```ts
import type { Game, ModApi, ModData } from '../../src/pixeldungeon/content/modTypes'

export const mod: ModData = { id: 'packrats', name: 'Pack rats', mobs: { ... } }

export function register(api: ModApi): void {
  class PackRat extends api.classes.DataMob { ... }
  api.registerClass('packrats:PackRat', PackRat)
}
```

- **Types.** [`modTypes.ts`](src/pixeldungeon/content/modTypes.ts) gives
  `ModApi` (the `api` passed to `register`), `ModData` (the `mod` export:
  a misspelt key or a string for a number is an error as you type),
  the content types (`MobDef`, `ItemDef` and the rest), and
  `Game<'Mob'>` for an instance of one of `api.classes`. Classes made from
  `api.classes` are typed through, so `this.param`, `beckon` or `damage`
  are checked and autocompleted. Import types only (`import type`): they are
  gone once built, and the `.js` stands alone.
- **Typecheck.** Write the mod inside a clone of this repository (the
  example sits in `examples/mods`, with a `tsconfig.json` that brings the
  game's sources in): `pnpm typecheck` checks it with the game.
- **Build.** `pnpm mod build examples/mods/packrats.ts` checks the mod,
  as installing would, and writes `packrats.js` beside it. Share the
  `.js`. The build strips the types and nothing more: no bundling, so a
  mod is still one file, importing nothing.
- **Live.** `pnpm dev` with `?devmods=packrats.ts` serves it compiled and
  reloads it on each save, as for a `.js` one.

## Mods from a link

A link to the game with `?mod=` and a mod's address offers that mod to whoever
opens it:

```
https://<owner>.github.io/pixel-dungeon-web/?mod=https://example.com/knight.json
```

The game fetches the file, says which mod it is and where it comes from, and
installs it only if the player chooses **Install it**; a `.js` file (or one
served as JavaScript) gets the code warning instead, as one picked from a
file would. Then it is an installed mod like any other. The link leaves the
address at once, so reloading does not offer it again.

What the game will and will not do, by design:

- **The player decides.** A link never installs or runs anything by itself.
  Loading mods from other sites is deliberate: it lets anyone share a mod
  with a link, so the choice to install, and the code warning, stay with
  the player, who should trust a code mod's maker as much as a program's.
- **https only** (or the game's own site): no `http:`, `data:` or
  `javascript:` links, and none with a user name or password in them.
- **Nothing of the player's goes with it.** The fetch sends no cookies and
  no referrer; the mod's host sees only that someone fetched the file. It
  gives up after 20 seconds, and refuses a file over 4 MB.
- **The host must allow it.** A browser fetches from another site only if
  that site says so (CORS): GitHub's raw files, gists and most static hosts
  do. A mod on one that does not says it could not be fetched.

## Saves, rankings and recovery

A saved game records the mods it was played with, and will not load while
one of them is off -- the game says which. Ranking records keep the list too.
Mods are stored with the saves, so **Export saves** carries them.

Turning mods on or off takes a restart (**Restart to apply**). If a mod keeps
the game from starting, open the page with `?nomods` to start without any,
then remove it from the Mods window.
