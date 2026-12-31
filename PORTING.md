# Porting status

A TypeScript + WebGL2 port of [Watabou's Pixel Dungeon](https://github.com/watabou/pixel-dungeon).

**Last updated:** 2026-12-14

---

## Scope

The upstream game is Java/Android and depends on Watabou's own engine library,
[PD-classes](https://github.com/watabou/PD-classes) (the `noosa` scene graph plus
a thin GLES 2.0 wrapper). Both are GPLv3, so this port is too.

| Source                 |   Files |       Lines |
| ---------------------- | ------: | ----------: |
| `PD-classes` — engine  |      66 |      ~7,500 |
| `pixel-dungeon` — game |     505 |     ~60,800 |
| **Total**              | **571** | **~68,300** |

Assets (131 files — sprite sheets, 5 tilesets, bitmap fonts, music and SFX) are
copied verbatim from upstream into `public/assets/`.

## Ground rules

These were settled before any code was written; they are the reason the port can
proceed file-by-file instead of becoming a rewrite.

1. **Hand-port `noosa` onto WebGL2.** No PixiJS, no Canvas2D, no runtime
   dependencies. The engine is only ~7.5k lines and the game calls into it
   constantly, so a faithful engine means the remaining ~61k lines translate
   mechanically rather than being adapted.
2. **Mirror the Java structure 1:1.** Same package layout, file names, class
   names, method names. Every `.ts` file has exactly one upstream `.java`
   counterpart at the matching path, so any file can be diffed against the
   original to find porting bugs, and upstream fixes stay portable.
3. **Preserve the save format.** Persisted classes register under their original
   Java fully-qualified names, so a save written by the Android game loads here.
4. **Input:** pointer/touch (faithful to upstream), plus keyboard and gamepad
   layered on top as a web addition.
5. **Divergences are listed, and only listed ones exist.** The tag
   `v1.9.1-port` is the faithful port, with none. Anything added or changed
   since is recorded under "Divergences" below, and a file with no upstream
   counterpart says so in its header. Behaviour not listed there should match
   upstream; if it does not, it is a porting bug.
6. **Content is data** (2026-12-29, chosen over rule 2's letter). Numbers and
   words move out of the classes into `pixeldungeon/content/`; the classes
   keep upstream's file layout and their behaviour, and read the rest from
   their entry. Snapshot tests, recorded from the code as it was ported, hold
   the default data to upstream exactly. Mods lay their own data over it.

### Directory mapping

Java has two roots that both contain a `utils` package, so they stay separate:

```
com/watabou/{noosa,utils,glwrap,...}   ->  src/watabou/{noosa,utils,gl,...}
com/watabou/pixeldungeon/**            ->  src/pixeldungeon/**
(no counterpart)                       ->  src/java/**    Java-semantics shims
```

---

## Progress

Legend: ☐ not started · ◐ in progress · ☑ ported · ✔ ported and exercised at runtime

### Engine — `src/watabou/`

| Package           | Files | Lines | Status | Notes                                                     |
| ----------------- | ----: | ----: | :----: | --------------------------------------------------------- |
| `utils`           |    17 | 1,839 |   ✔    | `BitmapFilm` skipped — unused by the game                 |
| `glwrap` → `gl`   |     9 |   770 |   ✔    | `Framebuffer`/`Renderbuffer` skipped — unused by the game |
| `gltextures`      |     4 |   395 |   ✔    | `Atlas` skipped — unused by the game                      |
| `glscripts`       |     1 |    82 |   ✔    |                                                           |
| `noosa`           |    19 | 3,140 |   ✔    |                                                           |
| `noosa/tweeners`  |     6 |   264 |   ✔    |                                                           |
| `noosa/particles` |     3 |   277 |   ✔    |                                                           |
| `noosa/ui`        |     3 |   248 |   ✔    |                                                           |
| `noosa/audio`     |     2 |   276 |   ✔    | Sample on Web Audio, Music on HTMLAudioElement            |
| `input`           |     2 |   175 |   ✔    |                                                           |

**The engine is fully ported.** Four upstream files are deliberately skipped
(`Atlas`, `Framebuffer`, `Renderbuffer`, `BitmapFilm`) — the game references none
of them.

### Game — `src/pixeldungeon/`

| Package                     | Files | Lines | Status | Notes                                                                                    |
| --------------------------- | ----: | ----: | :----: | ---------------------------------------------------------------------------------------- |
| _(root)_                    |    15 | 3,200 |   ✔    | Dungeon, Badges and its validators, Journal, Statistics, Rankings, Bones, the save       |
| `utils`                     |     3 |   241 |   ✔    | Utils, GLog, BArray                                                                      |
| `mechanics`                 |     2 |   251 |   ✔    | ShadowCaster (float-exact), Ballistica                                                   |
| `actors`                    |     2 |   789 |   ✔    | Actor, Char                                                                              |
| `actors/blobs`              |    15 | 1,610 |   ✔    | all fifteen                                                                              |
| `actors/buffs`              |    33 | 2,001 |   ✔    | all 33                                                                                   |
| `actors/hero`               |     5 | 2,116 |   ✔    | Hero, Belongings, HeroClass, HeroSubClass, HeroAction                                    |
| `actors/mobs`               |    35 | 5,293 |   ✔    | all 35, the five rare variants included                                                  |
| `actors/mobs/npcs`          |    10 | 2,077 |   ✔    | all ten: the quest-givers, shopkeepers, mirror image, golden bee and rat king            |
| `items`                     |    18 | 3,144 |   ✔    | all 18                                                                                   |
| `items/armor`               |    11 | 1,151 |   ✔    | Armor, the five suits and the four class armours                                         |
| `items/armor/glyphs`        |    11 |   829 |   ✔    | all eleven glyphs                                                                        |
| `items/bags`                |     5 |   401 |   ✔    | the backpack, keyring, seed pouch, scroll holder and wand holster                        |
| `items/food`                |     6 |   416 |   ✔    | all six                                                                                  |
| `items/keys`                |     4 |   200 |   ✔    | Key, and the golden, iron and skeleton keys                                              |
| `items/potions`             |    13 | 1,051 |   ✔    | Potion, its per-game colours, and all twelve potions                                     |
| `items/quest`               |     7 |   533 |   ✔    | the dried rose, rat skull, phantom fish, corpse dust, pickaxe, dark gold and dwarf token |
| `items/rings`               |    13 |   982 |   ✔    | all twelve and Ring                                                                      |
| `items/scrolls`             |    15 | 1,362 |   ✔    | Scroll, its runes, all twelve and Wipe Out                                               |
| `items/wands`               |    14 | 1,816 |   ✔    | Wand and all thirteen                                                                    |
| `items/weapon`              |     1 |   261 |   ✔    | Weapon                                                                                   |
| `items/weapon/enchantments` |    11 |   699 |   ✔    | all eleven enchantments                                                                  |
| `items/weapon/melee`        |    12 |   696 |   ✔    | MeleeWeapon and all eleven weapons                                                       |
| `items/weapon/missiles`     |     8 |   732 |   ✔    | MissileWeapon and all seven missiles                                                     |
| `levels`                    |    18 | 5,221 |   ✔    | all 18, the dead end below depth 26 included                                             |
| `levels/features`           |     5 |   377 |   ✔    | Door, HighGrass, Chasm, AlchemyPot, Sign                                                 |
| `levels/painters`           |    25 | 2,181 |   ✔    | all 25                                                                                   |
| `levels/traps`              |     8 |   396 |   ✔    | all eight traps                                                                          |
| `plants`                    |     9 |   911 |   ✔    | Plant and Seed, all eight plants and their buffs                                         |
| `effects`                   |    27 | 3,397 |   ✔    | all 27                                                                                   |
| `effects/particles`         |    19 | 1,334 |   ✔    | all 19                                                                                   |
| `sprites`                   |    54 | 4,154 |   ✔    | all 54                                                                                   |
| `scenes`                    |    12 | 3,255 |   ✔    | all 12, the sunrise included                                                             |
| `ui`                        |    29 | 3,628 |   ✔    | all 29                                                                                   |
| `windows`                   |    30 | 4,107 |   ✔    | all 30                                                                                   |

### Done so far

- Project scaffolding: Vite, TypeScript (strict), Prettier, Vitest.
- `src/java/` — Java-semantics shims (`toInt`, `idiv`, `format`, `Type`), the
  class registry standing in for `Class.forName`, `RectF`, `Bitmap.getPixel`,
  and asset path resolution.
- **`src/watabou/` — the whole engine**: utils, the WebGL2 wrapper, noosa and
  its tweeners/particles/ui, audio, and input.
- `src/pixeldungeon/` — the first layer: `utils` (Utils, GLog, BArray) and the
  six root files with no forward dependencies (Assets, Challenges, Chrome,
  Preferences, ResultDescriptions, Statistics), plus the empty `registry.ts`
  barrel ready to fill.
- The Actor/Char/Level hub as a vertical slice (see Strategy below), then field
  of view (`ShadowCaster`, `Ballistica`) and **level generation** — `Room`,
  `RegularLevel`, `SewerLevel`, `Patch` and the six core painters. Real Sewers
  levels now generate; `SewerLevel.test.ts` checks 600 of them.
- Rendering: `DungeonTilemap`, `FogOfWar`, `PixelScene`, and a render-only
  `GameScene`, plus the preference half of `PixelDungeon`.
- Hero walking: `Hero` (action loop, pathing, stairs walk), `HeroAction`,
  `HeroSprite`, `CharSprite`, `CellSelector` (tap, drag, pinch), `Door`,
  `HighGrass`, `Level.press`, `Dungeon.findPath` / `switchLevel`.

- Mobs and combat: `Mob` (the five AI states, alerting, beckoning, dying),
  `Bestiary`, the Sewers bestiary (`Rat`, `Gnoll`, `Crab`), their sprites via
  `MobSprite`, the buffs the AI reads (`Amok`, `Terror`, `Sleep`, `FlavourBuff`),
  `Char.attack`/`hit`/`damage`, the hero's attack, experience and levelling, and
  `Level.respawner` / `Level.mobPress`.

- Items: `Item`, `Heap`, `ItemSprite`/`ItemSpriteSheet`, `Bag`, `Belongings`,
  `Generator`, `Gold`, the equipment spine (`EquipableItem`, `KindOfWeapon`,
  `Weapon`, `MeleeWeapon` and all eleven melee weapons, `Armor` and all five
  suits), `Level.heaps`/`drop`, `Hero.actPickUp`, and the combat hooks that read
  what the hero wields and wears.

- HUD: `StatusPane`, `GameLog`, `Toolbar`, `QuickSlot`, `ItemSlot`, the attack,
  danger, loot, resume, buff, busy and health indicators, `Compass`, `Icons`,
  `Window`, `RedButton`, `HealthBar`, `ShadowBox`, and the `WndBag`/`WndItem`
  windows with `WndTabbed` and `IconTitle`; `Hero.rest` and `Hero.search`.

- Buffs: `Levitation`, `Invisibility`, `MindVision`, `Roots`, `Awareness` and
  `GasesImmunity`, the five potions they unlock, `Char`'s buff reactions, and the
  mind-vision reveal in `Level.updateFieldOfView`.
- Potions: `Potion` with `ItemStatusHandler` (the per-game colours, saved and
  restored), healing, strength and experience, `WndOptions`, and the POTION
  category in `Generator`.
- Examine and hero windows: `WndInfoCell`, `WndInfoMob`, `WndInfoItem`,
  `WndMessage`, `WndTitledMessage`, `WndHero` with `LabeledTab`, `HighlightedText`;
  `Level.tileName`/`tileDesc`, `Hero.className`.

- Particles: `Speck` (the shared sprite-sheet particle), `FlameParticle`,
  `SnowParticle`, `ElmoParticle`, `PoisonParticle`, `CellEmitter` and
  `BlobEmitter` over the `noosa` particle system, plus `GameScene.emitter` and
  the `CharSprite` emitters it feeds.

- Blobs: `Blob` (diffusion, seeding, bundling), `ToxicGas`, `ParalyticGas`,
  `Fire`, `Freezing`, the buffs they inflict (`Poison`, `Paralysis`, `Burning`,
  `Frost`), the four potions that make them, and the toxic, paralytic, fire and
  poison traps. With them `Char.damage` is whole (frost, paralysis, immunities,
  resistances) and `Hero.die` calls back into whatever killed the hero
  (`Hero.Doom`).

- Scrolls: `Scroll` with its per-game runes (`ScrollKinds`), `InventoryScroll`,
  the twelve scrolls and `ScrollOfWipeOut`, the SCROLL table in `Generator`,
  `Blindness` and `Rage`, the effects they show (`Flare`, `SpellSprite`,
  `Identification`, shadow and energy particles), `Hero.add`'s announcements,
  and fire burning scrolls in the pack and on the floor.

- Food and hunger: `Hunger` and `Regeneration` (attached by `Hero.live`), all
  six foods, fire and frost cooking mystery meat, the starting ration, crab
  loot, the FOOD table, and the level's item quota (a meal per floor, strength
  potions and upgrade and enchantment scrolls on schedule). Also
  `Hero.actOpenChest` and `onOperateComplete`, so chests and skeletons open.

- The stairs: `InterlevelScene` (descend, ascend, fall), `Dungeon.newLevel`,
  `saveLevel`, `loadLevel`, `resetLevel`, `deleteGame`, full `Level` bundling
  (heaps, creatures, gases), `Chasm.heroFall`/`heroLand`, `WndError`, and
  `GameScene`'s arrival sequence. Saved floors go through `src/java/files.ts`,
  which stands in for Android's private files: `localStorage` plus an
  in-memory copy.

- The rest of the Sewers: `SewerBossLevel` with `BossExitPainter`, `Goo` (with
  `GooSprite` and the `Ooze` buff), `Swarm`, `Skeleton` and `Thief` with their
  sprites, the `Pushing` effect, and `Hero.actUnlock` without keys.

- The game save: `Dungeon.init`, `saveGame`, `saveAll`, `loadGame`, `preview`
  and `droppedItems`; the hero's bundle; `GamesInProgress`, `Journal`, and
  `Badges`' badge list and persistence; `InterlevelScene`'s new-game and
  CONTINUE paths; `GameScene.pause` saving whenever the tab is hidden. The demo
  now boots through `InterlevelScene` and continues the saved run on reload.

- Keys: `Key` and the golden, iron and skeleton keys, the `Keyring` every hero
  starts with (and its tab in `WndBag`), `Belongings.getKey`/`countIronKeys`,
  the status pane's iron-key count, the hero unlocking doors, chests and the
  stairs, and Goo dropping the skeleton key.

- Special rooms: nine of the fourteen, plus the pit room — `WeakFloor`, `Pit`,
  `Crypt`, `Pool`, `Library`, `Treasury`, `Traps`, `Storage`, `Statue` and
  `Vault`, with the four mobs they need (`Mimic`, `Wraith`, `Statue`,
  `Piranha`) and their sprites, `Level.itemToSpanAsPrize`, and `Heap.open`'s
  mimic, tomb and skeleton-curse branches. With them the iron and golden keys
  finally have somewhere to come from, and `Room.entrance` throws rather than
  returning null, as upstream's iterator does.

**Class armour, and the armour kit (2026-12-22).** `ClassArmor` and the four
class armours, made by the King's armour kit from any armour, keeping its
strength, protection and glyph. Each class's special costs a third of the
wearer's health: the warrior's heroic leap, landing short of anyone in the way
and stunning everything round him; the mage's molten earth, burning and
rooting all in sight; the rogue's smoke bomb, blinding whoever sees him as he
jumps; and the huntress's spectral blades, one at every enemy in sight.

Upstream's `ClassArmor` has a `DR` field beside its `DR()` method; the field
is `drValue` here. `Armor.inscribe` now takes `Glyph | null` -- null clears, a
bare call rolls -- as upstream's overloads do, so a plain armour stays plain.
The kit's private `upgrade( Armor )` is `applyTo` here, since it would clash
with `Item.upgrade()`.

**The wells, the alchemy pot, and the last four traps (2026-12-22).**
`WellWater` and its three waters, `Alchemy`, the `MagicWell` and `Laboratory`
painters, the `AlchemyPot` feature and `Hero.actCook`, and
`Belongings.observe` / `uncurseEquipped`. Health heals, uncurses what is worn
and sates hunger, or fills a dew vial thrown in; awareness identifies what is
worn, opens every secret on the floor and grants `Awareness`, or identifies an
item thrown in; transmutation swaps a melee weapon for its tier partner and
turns potions, scrolls, rings, wands and seeds into others of their kind. A
water spends itself on use (the tile becomes `EMPTY_WELL`); an item it has no
use for is thrown back out. Tapping the pot walks the hero over and opens the
seed pouch; three seeds brew a potion, which pops out beside the pot (it is
no seed, so `Level.drop` bounces it, as upstream). Twelve special rooms of
fourteen now paint; ARMORY, GARDEN and ALTAR are left.

Kept from upstream: transmutation asks about strength before might, and might
extends strength, so a potion of might comes back as might. The three waters
are reached from `WellWater` through `optionalLate`.

With them, `AlarmTrap`, `GrippingTrap` and `SummoningTrap`, and
`LightningTrap` wired in: `Level.press` and `Level.mobPress` now spring all
eight traps. **Bug fixed:** every hidden trap fell through to the toxic trap,
so a hidden fire, paralysis or poison plate released toxic gas instead;
each now falls through to its own, as upstream. `Level.mobPress` sprang no
trap at all; a monster on a plate now sets it off. The summoning trap's
placeholder mob keeps its cells until the next `Actor.process` rebuilds the
occupancy map, which is upstream's behaviour too.

**The last special rooms, and the rat king (2026-12-22).** `ArmoryPainter`
(with `Bomb`), `GardenPainter` (with `Foliage`, `Honeypot` and the golden
`Bee`), `AltarPainter` (with `SacrificialFire` and its `Marked` buff) and
`RatKingPainter` (with the `RatKing`), plus the blast, smoke and sacrificial
particles. Every room type now has its painter. Generator's MISC row (bombs and
honeypots, two to one) was empty until now, so those rolls had been falling
through to other categories; `items/MiscKinds` fills it, as `PlantKinds` fills
the seeds. Checked in the browser: a garden's light shadowmelded the hero, a
honeypot shattered in hand let out a bee, the hero stepping on the altar was
marked with the fire's blue flames, a bomb's blast, and the rat king asleep
among his chests, waking with "I'm not sleeping!".

Upstream crash avoided: a garden can plant both its sungrass bushes on one
cell, and `Level.plant` then withers the first, which reaches `Dungeon.level`
-- null while a floor is being built, so upstream throws. Here a floor under
construction just replaces the plant.

**The last two wands (2026-12-22).** `WandOfRegrowth` with the `Regrowth`
blob, and `WandOfFlock` with its `Sheep`, `SheepSprite` and `WoolParticle`
(so `MagicMissile.wool` draws its own trail now). Both are back in
Generator's WAND row at upstream's numbers, 6 and 10; until now they could
not drop. Upstream's inner `WandOfFlock.Sheep` is its own module here,
`actors/mobs/npcs/Sheep`, reached through `late`: the wand sits in the WAND
row, the Generator is imported by Mob, and a sheep extends Mob. Kept from
upstream: Regrowth works out whether a cell should become grass or tall
grass, then always sets tall grass.

**The rare variants, Lloyd's beacon, and the return (2026-12-22).**
`Bestiary.mutable` now turns one in thirty of the rat, thief, brute, monk and
scorpio into the `Albino`, `Bandit`, `Shielded`, `Senior` and `Acidic`, with
their sprites and `Badges.validateRare` (each variant's badge, and the trophy
for all five). `LloydsBeacon` is Goo's loot again, a third of the time, and
its return across floors runs `InterlevelScene.returnTo` and GameScene's
RETURN arrival -- both had waited on "the quests", which have long been in.
Upstream's Bandit declares an `item` field that hides the Thief's and is never
read; it is left out. Also the `Speed` buff, so `Char.spend` is whole (nothing
upstream grants it). Checked in the browser: the variants' sprites (swapped
in through an edited save, which also loaded them), a flock of sheep, and the
beacon set on depth 1, carried down and used to return.

**Signs, the dead end, the jump, and the small pieces (2026-12-22).** `Sign`
(a tip per depth, then signs that burn), `DeadEndLevel` past depth 26 (the
Dungeon and Bestiary defaults had still claimed Yog's floor and the last
level were unported; past 25 the bestiary sends evil eyes, as upstream),
`Chasm.heroJump`'s confirmation, `WndInfoPlant`, `Toast` and `SimpleButton`
(so the cell selector shows its prompt), `DiscardedItemSprite`,
`BloodParticle`, and the status pane's level-up star burst, which had been
missing without a stub. Checked in the browser: the examine prompt, a sign's
tip, the sungrass window, the bleeding avatar and the star burst, an item
spinning away into a chasm, and the jump window, then the fall to depth 4.

**The last windows and the sunrise (2026-12-23).** `WndJournal` and
`WndCatalogus` (from the hero window, and the catalogue from a long press on
the pack), `WndClass` with `HeroClasses.perks` (tapping the chosen class on
the hero picker), and `SurfaceScene`: climbing out of depth 1 with the Amulet
now ends under the open sky -- a gradient sky, drifting clouds, swaying
grass, the hero's portrait and a pet that jumps when the sky is tapped --
instead of on the rankings. Upstream's grass patch declares its own `angle`,
hiding Visual's; it is `swayAngle` here. Checked in the browser: the class
window, the catalogue (both tabs, and a known potion's description), the
journal listing a well, and the walk out with the Amulet to the sunrise and
back to the title.

**The last soft stubs (2026-12-23).** Upstream's 25 Bundle aliases (old saves'
class names, registered by name in PixelDungeon's constructor); the scale-up
setting rebuilding from the title; the brightness setting lighting a game in
progress; the second quickslot saved only while shown (both its saves had
ignored the toggle); picking up a known scroll of upgrade or enchantment, or
potion of strength or might, announced in the highlight colour, and a dewdrop
not announced at all (the port had announced it); and the scene-switch error
returning to the hero picker, as upstream, instead of reloading the floor.
What remains of `skipped` is six deliberate guards (a category, painter, trap
module or spawn entry that is missing falls back with a warning) and the
Android-only immersive mode. Every one of upstream's 505 source files has its
port.

Checked in the browser: a well of awareness and one of health drunk from (the
log line, the buff, full health, the dry well), and a laboratory found,
unlocked with its own key, and three seeds thrown in one by one through the
seed pouch, the third brewing a potion beside the pot; the pot's liquid also
survived a save and reload. That check found **`WndBag` had never ported its
SEED and WAND modes**, nor the boomerang counting as a weapon: the pot's
picker showed the seeds but ignored taps on them, and the magic missile's
disenchant greyed out every wand. The slot's condition is now a module
function, `selectable`, so a test can ask it without building textures.

The huntress's blades are thrown, and land, after her turn is paid for. With
no scene to fly through they would land at once instead -- each emptying the
target map and ending her turn again -- so headlessly their landings wait
until the throw is done, which is the order upstream's always come in.

Checked in the browser: the kit turned a warrior's cloth armour into the
warrior suit, and his leap, through the real jump animation, landed one short
of a rat and stunned it, for a third of his health.

**The subclasses (2026-12-22).** The Tome of Mastery and its choose-your-way
window, Tengu dropping it, a class that has mastered its craft starting with
it, and every way of fighting: the gladiator's combo, the berserker's fury,
the warlock's soul-eating (already ported), the battlemage's charged wand, the
assassin's surprise attack, the freerunner's dodge on the move, the sniper's
armour-piercing missiles and his mark, and the warden's gifts from plants and
grass (already ported, now reachable). With them, the third-boss badge per
way, the 7-hit combo badge, and the mastery badge on picking the tome up.

Kept from upstream, with a test: the battlemage's case in `Hero.attackProc`
has no `break`, so it falls through to the sniper's -- a battlemage's thrown
weapons mark their targets too. And a hero who already has a way reads a Tome
of Remastery, which offers only the other.

**Two `Hero` bugs the subclasses exposed.** `defenseSkill` let every class
turn spare strength over his armour into evasion; upstream allows only the
rogue (where the freerunner's bonus also lives). And `Hero.damage` was never
overridden, so taking damage did not stop resting to full health.

The window's tests use a stand-in that binds itself into `late` from inside
`vi.mock`'s factory, as the real window does; the real one was checked in the
browser, choosing the gladiator. Still owed: the class-description window,
`WndClass`.

**Third stale-stub sweep (2026-12-22).** Twelve stubs closed: the weapon and
armour info texts (which had waited on the item window long after it landed);
fire burning the scroll a thief carries off; frozen carpaccio's barkskin and
mystery meat's slowness; a found secret door marked as discovered; gold landing
with a scatter of coins and its chink; the cyan flare over a monster put to
sleep; the graveyard's tombs, gold but for one random item; `Char.
updateSpriteState`, which puts a sprite's states back after a reload; and the
`Shadows` buff -- shadowmelding, from the garden's foliage -- with the two
things it does upstream: slowing hunger by half again, and narrowing sight to
the hero's own cell. The foliage itself waits on the Garden room.

`MeleeWeapon.info` keeps upstream's use of the raw `name` field where
`Armor.info` calls `name()`, so a weapon's text omits its enchantment's prefix
and an armour's includes its glyph's. `Armor.typicalDR()` is new.

One new cycle: `ItemSprite` importing `CellEmitter`, found by the same
one-file-at-a-time bisect; it goes through `late`. And the harness lesson
again: the graveyard test painted with `Dungeon.level` set, so two graves of
three fell down the previous floor's pits. The painting now happens with no
current level, as in the game. That test was also too weak at first -- "at
most one grave is not gold" holds when none is -- and now requires, over thirty
graveyards, that most have exactly one.

Checked in the browser: the coins scatter, the flare shows over a sleeping
rat, and the short sword's window reads "This short sword is a tier-1 melee
weapon. Its average damage is 6 points per hit." No console errors.

**Weakness, and the hero's speed in heavy armour (2026-12-22).** Upstream reads
strength through `STR()`, two less while weakened, in fifteen places. The port
had read the raw `STR` field in all of them, so the Weakness buff set its flag
and nothing ever looked at it. The method is `Hero.getSTR()` here -- the field
keeps upstream's name, as `Item.getLevel()` does -- and it is used for the
hero's evasion, unarmed damage and speed, the weapons' accuracy, speed and
damage, the missile info text, the item slot's strength warning and the hero
window. The raw field stays where upstream reads it raw: saving, the rankings
window, and the potions and kits that raise it.

`Hero.speed()` had also skipped armour encumbrance outright, though it needed
nothing unported: armour heavier than the hero's strength slows him by 1.3 a
point now, as upstream.

**`Random.Int( min, max )` excludes `max` -- an audit (2026-12-22).** The port
has two two-argument rolls: `IntBetween`, which is upstream's exclusive
`Int( min, max )`, and `IntRange`, upstream's inclusive `IntRange`. Twenty-nine
rolls in sixteen files used `IntRange` where upstream wrote `Int( a, b )`, so
each could land one higher than upstream ever does. Among them: every
generated ring could be +3 where upstream stops at +2; gold piles reached a
top upstream never does; the Caves boss floor could build a room against the
edge of the map; and the damage of four wands, two enchantments, the lightning
trap, and the Shaman, Warlock, Spinner and DM-300 ran one point high.

Found by parsing every upstream two-argument `Random.Int` call --
parentheses balanced, since a regex missed the nested ones -- and comparing
each file's count with the port's `IntBetween` calls. All match now but
`Mob`'s, which is the assassin's bonus, owed to the subclasses. When porting
a roll: upstream `Random.Int( a, b )` is `IntBetween(a, b)`, always.

**Missile weapons, and throwing (2026-12-22).** `MissileWeapon` and all seven
missiles -- dart, curare dart, incendiary dart, shuriken, javelin, tomahawk and
boomerang -- with `MissileSprite`, `Item.cast` and `doThrow`, `Hero.shoot` and
its ranged weapon, and the `Bleeding` buff the tomahawk leaves. Anything can be
thrown now: it flies to the first creature or wall in its way and lands or
strikes there. The warrior and rogue start with eight darts quickslotted, the
huntress with her boomerang; the Scorpio and Tengu throw a dart and a shuriken
that are seen in flight, their attacks landing when the missile does. The
generator rolls the five findable missiles (the dart, the boomerang and the
short sword are kit-only, weight 0), and the Ghost's `MISSILES:` reroll is back.

Missile-dependent upstream rules now in force: a warrior throws as if three
points weaker and a huntress two stronger, and throws faster too; a missile is
half as accurate at point-blank range; and excess strength adds damage in melee
-- or, for a huntress, only when she throws. That last condition had been lost:
the port gave the bonus always.

**Two things the missiles exposed.** `EquipableItem.cast` was missing:
upstream lets go of a held item before throwing it, so without it a thrown
weapon landed on the floor _and_ stayed in the hand. A mutation that kept the
boomerang out of the hand survived because of it, which is how it was found.
And upstream's two-argument `Random.Int( min, max )` _excludes_ `max`; it is
the port's `IntBetween`, not `IntRange`. Every missile's stack roll and the
bleed's decay use it -- with `IntRange`, a bleed of 1 could roll 1 for ever.

`Hero.damageRoll`'s unarmed formula spent a random roll where upstream returns
1 outright at strength 10 or less; it matches now. Still owed to the subclasses:
the sniper's mark speeding a throw, and the berserker's fury.

**A mistake of mine in the mutation run, recorded so it is not repeated.** I
kept the files to mutate in a space-separated string, which zsh does not split:
no backup was made, and seventeen mutations piled up unrestored in files whose
work was not yet committed. Each mutation was an exact replacement, so each was
reversed by its unique context, asserting exactly one match. Mutation runs now
use an array, and check after every mutation that its file is byte-identical
to its backup, stopping if not.

Checked in the browser: a warrior's dart flew point-first from the quickslot
and struck a rat for 3; a held boomerang left the hand in flight, struck, and
came back to it; and a Tengu's shuriken flew spinning, his attack landing with
it. No console errors.

**Second stale-stub sweep (2026-12-22).** Eleven stubs whose dependencies had
landed, closed against the Java: the thief's ring of haggler, the evoke burst,
the scroll of challenge waking mimics, the healing potion's cures and sparkle,
the mage's meal charging his wands, the hero picker remembering the last class,
a warden's barkskin from high grass, the ring of elements' full list, the
potion of purity clearing gases, and `Heap.transmute` -- a `notPorted` that had
waited on seeds and the generator. Transmute's only caller is the alchemy pot,
still unported, but the method is whole and tested.

Narrowed rather than closed: the healing potion's cure for Bleeding, which is
not ported. The warden's barkskin is live, but nobody can become a warden
until the subclasses land.

Two of the new imports made cycles, found by putting each touched file back
alone and counting load failures in `imports.test.ts`: GameScene importing
`HeroClass`, and the ring of elements importing three mobs and a trap. Both go
through `late` now. `LightningTrap`'s electricity is a singleton instance in
this port, so the ring resists its constructor.

Checked in the browser: the healing crosses and the evoke sparkles show on the
hero, and after a mage game the hero picker opens on the mage.

**The four NPC slices, checked in the browser (2026-12-21).** The extension was
back, and the Wandmaker, Blacksmith, Imp and shops were played through in one
session with no console errors:

- _Shops._ Depth 6 sold its fifteen wares; the seed pouch was 500g (50 x 5 x 2),
  bought, and went into the pack with its own `WndBag` tab. A ration sold for
  10g and the sell bag reopened fresh. A weightstone balanced a sword for
  speed through `WndBalance`. The last shop, once the imp was paid, held his
  fourteen wares, him solid in a pool of water, and the sign.
- _Wandmaker._ The berry quest planted one rotberry; his shield shows as a pale
  ring. The seed went into the seed pouch by itself, and the battle wand came
  identified, with "Good luck in your quest, warrior!".
- _Blacksmith._ Closing his window handed over the pickaxe. Mining worked
  through the real swing animation: a vein turned to wall and gave one ore,
  and with no vein left a swing gave nothing. He reforged a +1 and a +0 cloth
  armour into a +2.
- _Imp._ Drawn faint, he called "Psst, warrior!" once. A monk dropped a token
  and a golem did not; eight tokens bought a Ring of Detection +5, and he left
  with "See you, warrior!".
- _Save and load._ Reloading the depth-21 game brought back the imp's shop,
  his completed quest and the troll's finished reforge.

Two things that looked wrong and are upstream's. Picking up a Rotberry seed
with a seed pouch logs its roar **twice**: `Item.collect` redirects into the
pouch with a virtual `collect( pouch )`, so the seed's override runs once for
the pouch and again on the way out. And the loot indicator shows a ware the
hero stands on, as it shows any heap that is not hidden.

One thing that was wrong, and demo-only: the hint in `main.ts` said "Sewers" on
every floor, left from when there were only sewers. It names the region now,
using the names upstream's story windows give.

**The shops (2026-12-21).** `ShopPainter`, `Shopkeeper`, `ImpShopkeeper`,
`ShopkeeperSprite`, `WndTradeItem` and the `Weightstone` with its `WndBalance`.
Depths 6, 11 and 16 each sell fifteen wares -- their floor's weapon, armour and
pouch, a weightstone, and the same staples -- and the last floor sells the
imp's fourteen once his quest is paid. `Hero.actBuy` closes a `notPorted` that
has stood since the first slice, and the toolbar's look-at shows a ware's
price.

Upstream's two `WndTradeItem` constructors, `( Item, WndBag )` to sell and
`( Heap, boolean )` to buy, are one overloaded constructor here that tells them
apart by its first argument, so every call site reads as upstream's does. Its
private `sell`, `sellOne`, `buy` and `price` touch no window state, so they are
public statics, which lets the trade be tested without laying a window out.
Upstream's price uses Java's integer division twice; both are `toInt`.

Kept from upstream: the keeper flees -- and burns every ware -- at the first
harm _or buff_; and `placeShopkeeper`, unlike the other painters that place an
npc, never calls `Actor.occupyCell`.

**A harness lesson.** A level must be built with `Dungeon.level` null, as
`Dungeon.newLevel` builds it. With it set, `Level.drop` consults the static pit
map -- still the previous floor's -- and dropped two of the last shop's wares
down chasms that were not there. Every suite builds that way now: the browser
session's full runs caught the Blacksmith's forge test losing both its items
to it, so the other 20 places were switched too.

**Browser check:** done, 2026-12-21 -- see the entry below on the four NPC slices.

**The pouches, and every challenge honoured on the floor (2026-12-21).**
`SeedPouch`, `ScrollHolder` and `WandHolster` are in, with their tabs and icons
in `WndBag`, the all-bags badge, and `Bag.execute` opening a bag -- a stale stub
that had waited on `WndBag` long after it landed.

`Level.drop` is whole. Under a challenge, what it forbids turns into its worth
in gold as it lands -- food, armour, healing potions, the seed pouch, scrolls
and the scroll holder (scrolls of upgrade excepted) -- so the challenges that
`WndChallenges` has offered for some time now actually take hold there. And an
alchemy pot takes only seeds; anything else lands beside it. That needs no
alchemy blob, so it is in now.

Kept from upstream: `WandHolster.onDetach` stops its wands charging but skips
`super.onDetach()`, so the holster keeps its owner.

The all-bags badge reads the pouches through `optionalLate`: every bag passes
through it, including in suites that never load the registry, and a pouch
whose module never loaded cannot be the bag in hand.

**The ambitious imp, and all four quests (2026-12-21).** `Imp`, his golem and
monk quests, `DwarfToken`, `ImpSprite` and `WndImp`. Monks and golems drop
tokens once he has asked; six golems or eight monks earn his ring. With him
every quest-giver is in, and `Dungeon` resets, saves and loads all four
quests: the last of those three stubs are closed.

Paid, he leaves for the floor below, and `LastShopLevel` opens its shop and
signs the entrance room. The shop room is typed `SHOP` -- but `ShopPainter`
and the shopkeepers are not ported, so it is painted as a standard room with
the usual warning, as the earlier shop floors already are. That is the next
slice.

Kept from upstream: his `restoreFromBundle` has no `else reset()`, unlike the
other three, so a save without his node leaves the quest as it was; his
`spawn` takes the entrance room and ignores it; and his ring is rolled
uncursed, raised by two, _then_ cursed -- so it reads as cursed until
identified, though it is a good ring.

`ImpSprite` is shared with the shopkeeper imp, and draws the quest-giver at
0.4 alpha; it tells them apart through `late.Imp`.

`WndImp` is a plain `Window`, not a `WndQuest`, so its tests stand in for both
and fetch the real `WndImp` with `vi.importActual` where its payment is under
test. Two mutants survived the first tests: a token-condition one that never
applied because Prettier had reflowed the line (the mutation script now
asserts the pattern matched -- it did, which is how this was caught), and
"the sign may land on the stairs", too rare to hit until the test decorated
the floor 200 times.

**Browser check:** done, 2026-12-21 -- see the entry below on the four NPC slices.

**The troll blacksmith (2026-12-21).** `Blacksmith`, his gold and blood quests,
the `Pickaxe` and `DarkGold`, his sprite with its anvil sparks, the
`BlacksmithPainter` that builds his forge, and `WndBlacksmith` for reforging.
The caves claim a standard room for him, and `Dungeon` resets, saves and loads
his quest; only the Imp's half of those stubs is left.

Unlike the other two, his quest is a set of flags rather than a type with
handlers, so `Blacksmith.Quest`'s fields are public -- upstream reaches them
privately from the enclosing class, which a module-level class does not have.
He hands the pickaxe over only when his window is _closed_ (`onBackPressed`),
and the test's `WndQuest` stand-in carries that method for it.

The pickaxe's `proc` deliberately skips `super.proc`, as upstream's does: it
neither enchants nor learns its level by use. It is bloodied only by the blow
that kills a bat.

**Two lessons from the tests.** A forge test asserting two _heaps_ failed one
game in nine: the painter's two drops can land on one cell and share a heap,
as upstream. It counts items now. And a test that repainted the forge while
letting heaps pile up hung -- in time they covered every cell the troll could
take, and the painter's own search for a free cell never ended. Mutation runs
now go under `timeout`.

**Browser check:** done, 2026-12-21 -- see the entry below on the four NPC slices.

**The old wandmaker (2026-12-21).** `Wandmaker` and his three quests are live,
with `CorpseDust`, `PhantomFish`, his sprite and its shield, and `WndWandmaker`.
The prison's entrance room spawns him, and `Dungeon` resets, saves and loads
his quest; only the Blacksmith and Imp halves of those stubs remain. All ten
reward wands were already ported.

His quest mirrors the ghost's in shape: a string union picks one of three
handlers, `Wandmaker.Quest` is a static getter, and the old-save path maps a
boolean `alternative` onto the dust or the berry. Unlike the ghost, he places
the ingredient on the floor only once the hero has been asked.

Kept from upstream: the fish quest is _rerolled_ on a floor more than a
sixteenth water -- too many places for the fish to hide -- and the reward
window's constant keeps its spelling, `TXT_FARAWELL`.

**Testing a quest's `interact()` headlessly.** The ghost's tests could not call
it, because it builds a window. The wandmaker's mock `WndQuest` with a plain
recorder (`vi.mock`), so `interact()` runs for real and `WndWandmaker`, which
extends it, can be built and its choice driven. The quests' remaining tests
should do the same.

**Browser check:** done, 2026-12-21 -- see the entry below on the four NPC slices.

**The sad ghost (2026-12-21).** `Ghost` and all three of his quests are live,
with what they bring: `FetidRat`, `CursePersonification`, the `DriedRose` and
`RatSkull` quest items, their sprites, and `WndQuest` and `WndSadGhost` -- the
first two of the quest windows. `Dungeon` resets, saves and loads his quest;
the Wandmaker, Blacksmith and Imp halves of those three stubs are still open.

Upstream hangs each quest's handler off its enum constant; here the quest type
is a string union and `Quest.handler()` picks the handler, with the same three
anonymous handlers behind it. `Ghost.Quest` is a static getter because the
`Quest` class is declared after `Ghost` in the file.

Kept from upstream: the old-save path that maps a boolean `alternative` onto
the rat or the rose, and `CursePersonificationSprite` stopping its cloud in
`kill()` where `FetidRatSprite` does it in `die()`.

One deliberate gap, marked `MISSILES:` in `Ghost.Quest.spawn`: upstream rerolls
the ghost's weapon while it is a missile weapon. `Generator` cannot produce one
until the missiles package lands, so the reroll is left out and must be put
back with it.

**Windows cannot be constructed headlessly** -- the chrome texture needs GL --
so the reward test builds a `WndSadGhost` with `Object.create` and drives
`onSelect` directly. That tests what choosing does; the layout was checked in
the browser instead.

Verified in-browser on depth 4, where the ghost always appears: the rat quest
played end to end (crab killed, fetid rat appeared, skull dropped, armour
chosen, "Farewell, adventurer!"), and the curse quest likewise (yes/no window,
the ghost fading into a 22-HP curse, the curse dying back into the ghost on the
same cell, "Thank you, warrior!", mace chosen). No console errors.

**The NPC base, and the first of them (2026-12-21).** `NPC` and `MirrorImage`
open the `actors/mobs/npcs` package -- the largest thing still unported. An
NPC has one hit point, gives no experience, is not hostile, and never comes
when beckoned; what sets each apart is `interact()`.

With it, the hero finally tells an NPC from an enemy: walking into one is an
`Interact` rather than an `Attack`, and `Hero.actInteract` closes a `notPorted`
that has stood since the first slice. Walking into a mirror image swaps the
two of them, which is what that NPC's `interact` does.

`Multiplicity` is no longer a partial: the glyph summons a real image now.

**The image keeps the numbers it was made with** rather than reading them off
the hero each turn, so it does not grow stronger while it stands -- and it is
spent after a single blow, destroying itself inside `attackProc`.

**Milestone reached (2026-12-19): armour is whole too.** All eleven glyphs are
ported, with `Armor.Glyph` and `GlyphKinds` mirroring `Weapon.Enchantment` and
`EnchantmentKinds`. An inscribed armour takes the glyph's name and glow, one
extra tier of protection, and saves and loads it; `ScrollOfEnchantment` now
works on both halves of what it is pointed at.

**A glyph's `proc` returns the damage; an enchantment's returns a boolean.**
That is the one structural difference between the two packages, and it is what
lets viscosity swallow a blow whole and hand it back a point per turn through
its own `DeferedDamage` buff.

Two upstream `FIXME`s are copied with their comments: `Bounce` pressing a mob
and a hero through different methods, and `Viscosity.DeferedDamage` naming the
glyph by hand in the death message rather than asking it.

`Multiplicity` is the one partial: `MirrorImage` is an NPC and the NPCs are not
ported, so no image is summoned. The cell search still runs and the health is
still paid when there was somewhere to put one, which keeps both the random
sequence and the cost faithful.

Two things the port was missing turned up on the way: the standalone
`effects/particles/EarthParticle`, which is a different class from
`MagicMissile.EarthParticle` (upstream has both), and `Earthroot.Armor`, which
needed a `late` binding under the name `EarthrootArmor` because `Armor` is
taken.

Verified in-browser: 2,200 rolls gave all eleven glyphs flat at about 200 each,
as equal weights predict; a "cloth armor of stench" showed the green glow and
raised its damage reduction from 2 to 3; and a rat beating on it released a
cloud of toxic gas of volume 20, exactly upstream's seed.

**Stale stubs swept (2026-12-19).** Six `skipped` calls were still claiming a
dependency was unported when it had landed slices earlier: `purpleLight` (the
wand of amok's bolt, waiting on PurpleParticle), `Bat.resistances Leech`,
`GasesImmunity`'s Vertigo entry, `EquipableItem.equipCursed`, and the mimic
that wakes when its heap is burnt or frozen. All six are wired now.

Worth doing periodically: a stub whose dependency has since arrived is worse
than no stub, because the ledger says the gap is still there. The check is to
grep each stub's named dependency against the tree.

**Milestone reached (2026-12-18): weapons are whole.** All eleven
enchantments are ported, and `Weapon.Enchantment.random` rolls them on the
upstream weights. This closed twenty stubs -- more than any other single
package -- because the `Death`, `Leech` and `Fire` entries had been missing
from mob resistance tables since the Prison.

**Three mobs needed their immunity sets made lazy.** `Statue`, `Skeleton` and
`Wraith` built theirs in a static initialiser, which cannot name anything
reached through `late`: those modules have not loaded when the mob's own is
evaluated. They now build on first use, like every other mob's.

**Fourteen test suites were loading a partial graph.** They import the modules
they name rather than `registry.ts`, which was harmless until a weapon asked
for an enchantment and `late.EnchantmentKinds` threw. They now import the
registry, as the newer suites already did.

That change immediately exposed a test that had been passing vacuously:
`Generator.test.ts` asserted every rolled item was one of seven kinds, and
`Seed` was not among them -- the suite had never loaded the plants, so seeds
were never rolled. SEED is a prob-5 category upstream; the list was wrong, not
the generator.

Verified in-browser: two thousand rolls through the real module graph gave all
eleven kinds in their upstream proportions (Fire 491 and Poison 501 against an
expected 476, Death 53 and Leech 41 against 48), and a hero given a "blazing
short sword+8" -- orange glow, name taken from the enchantment -- set what he
hit on fire.

**Milestone reached (2026-12-18): the game can be won.** `HallsBossLevel`,
`Yog` with his two fists and his larvae, `LastLevel`, the `Amulet of Yendor`
and `AmuletScene` finish the descent. All twenty-six floors generate, and a run
can now end in victory rather than only in death.

**Yog is the strangest boss to port.** He never moves and never strikes: he
sits `PASSIVE` while his fists fight for him, halves the damage he takes once
per fist still standing (`dmg >>= fistsCount`), buds a larva every time he is
hit, and cannot be beckoned. His fists die with him.

`fistsCount` is a static that upstream never resets, because one Yog exists per
run and a fresh launch starts at zero. A test file makes several, so
`endgame.test.ts` puts it back by hand -- noted at the line, since it looks
like a missing reset and is not one.

**Two win paths, one of them deferred.** Taking the amulet opens `AmuletScene`,
which ends the game into the rankings -- fully ported. Carrying the amulet up
out of depth 1 is the other, and upstream walks out into `SurfaceScene`, a
387-line sunrise over the fields. That scene is not ported: the win is recorded
either way and only the celebration is missing, so the rankings stand in for it
and the call site says so.

**Not a bug, and left alone.** After a win, `warrior24.dat` and its neighbours
survived while `warrior.dat` went. `deleteGame` walks depth files upward and
stops at the first gap -- and a test that jumps from depth 1 to 24 leaves a gap
a real descent never has. The port matches upstream line for line here; fixing
it would be a deviation, not a fix.

Verified in-browser, the whole ending: depth 25 builds empty, stepping out of
the cell seals it and wakes Yog-Dzewa at 300/300 with both fists while the
stairs vanish; killing him takes the fists with him, drops the skeleton key and
gives the stairs back; depth 26 is the lava-ringed chamber with the amulet on
its pedestal; lifting it opens the amulet scene; and ending there writes
"Obtained the Amulet of Yendor" into the rankings with `win: true`, a doubled
score, and the victory badges for the class that did it.

**Milestone reached (2026-12-18): the Halls, and the dungeon's whole descent
bar its last two floors.** Depth 21 is `LastShopLevel` and 22-24 are
`HallsLevel`, with `Eye` and `Scorpio`, their sprites, the `Torch` item, and
the `Cripple` buff. Only Yog's floor (25) and the amulet level remain.

**The halls go dark as you go down.** `viewDistance` is `max(25 - depth, 1)` --
three cells at 22, one at 24 -- which is why every halls floor seeds a torch
into its own loot before generating.

**A real bug that seeding found.** `Level.create()` reset `itemsToSpawn` to
empty, which upstream does not: upstream initialises it at its declaration
only. `HallsLevel` is the first subclass to add an item _before_ calling
`super.create()`, so the reset had been silently eating anything seeded that
way for the whole port. Removed, with a comment saying why it must stay
removed.

**Another `late` edge.** `Chasm` cripples a hero who falls, but a level feature
importing a Buff pulls the whole actor graph in while `Level` is still loading,
so `Buff` and `Cripple` both go through `late` there. Bisected to Chasm by
reverting each of the three call sites in turn -- `Char` and `FrozenCarpaccio`
import `Cripple` directly without trouble.

Deliberately left out: the Imp quest, which is what stocks the shop, so
`LastShopLevel` lays the room out and leaves it an ordinary one; and the
`MissileSprite` the scorpio's spike needs, as with Tengu's shuriken.

Verified in-browser: depth 22 builds a halls floor with view distance 3, a
torch on the floor and the right bestiary; the Demon Halls chapter card shows
on arrival -- the last of the five -- and the floor carries fifteen fire vents
with flames alive in them.

**Milestone reached (2026-12-17): the City, and four regions of five.**
Depths 16-19 are `CityLevel` and 20 is `CityBossLevel`, with `Warlock`,
`Golem`, `Succubus`, `King` and his `Undead` court, their five sprites, and
`ArmorKit`. A run now goes from the sewer grates to the King's throne hall.

**The King fights from his pedestals.** He does not close on the hero while he
can still summon: `getCloser` walks him to whichever of the hall's two
pedestals is next, and standing on it he calls up his dead court instead of
striking. The army he can hold is `1 + 5 * (HT - HP) / HT` -- one at full
health, five when he is nearly down -- so hurting him makes the fight harder
before it makes it easier. Standing on the pedestal he wants denies it to him
and he switches to the other.

**The cycle this region introduced.** `King` reads `CityBossLevel.pedestal`,
and the Bestiary reaches King, and `CityBossLevel` reaches the Bestiary back
through `CityLevel`'s own graph -- so the level comes through `late`. The
previous two bosses never needed this: neither Tengu nor DM-300 refers to its
own level.

`ArmorKit` is a partial: the item is here so the King's drop is faithful and a
save round-trips it, but applying it needs `ClassArmor`, which belongs to the
subclasses. Choosing APPLY says so.

Verified in-browser: the throne hall builds with its two pedestals, twelve
statues and the library below; stepping up out of the library spawns the King
at 300/300 and locks the door; and with him at 60/300 on a pedestal, attacking
raised exactly five undead dwarves -- his cap at that health -- with "Arise,
slaves!" in the log.

**Weakness, Charm and Light (2026-12-17).** Three small buffs the City needs,
ported ahead of it because five stubs elsewhere were already waiting on them:
`Char.isCharmedBy`, `ScrollOfRemoveCurse`, `Burning.act` (burning is its own
light source), and `Dungeon.switchLevel`, which now keeps a lit hero's wider
view across the stairs.

`Light` had to join `late`: it reads `Dungeon.level.viewDistance`, so Dungeon
cannot import it back. It is loaded from the registry barrel for the same
reason `FloatingText` is.

A test of mine was wrong rather than the code: `Belongings.discharge` takes one
charge off each wand, not all of them, and the first version of the Weakness
test asserted zero. Checked against the Java and corrected.

**Milestone reached (2026-12-17): the Caves.** Depths 11-14 are `CavesLevel`
and 15 is `CavesBossLevel`, with `Spinner`, `Elemental`, `Monk` and `DM300`,
their sprites, the `Web` blob and `WebParticle`. The dungeon now runs from the
sewer grates to DM-300's cavern -- three of its five regions.

**The caves are not built like the floors above.** `CavesBossLevel` does not
extend `RegularLevel` at all: it gouges eight overlapping slabs out of the rock
and walls off a chamber in the middle, which is where the hero starts. Stepping
outside seals it and wakes DM-300 somewhere out of sight; its key brings the
wall down again. On the ordinary caves floors, two rooms that share a long wall
but no door get a chasm between them -- except on depth 14, where a chasm would
drop the hero straight past the boss.

**An upstream typo kept.** `CavesBossLevel.build` reads `ROOM_LEFT` where it
plainly means `ROOM_TOP`. The two are equal on a 32x32 map, so it has never
shown; copying it keeps the layouts this port generates identical to upstream's,
which is the point of the exercise. Noted at the line.

**One real difference caught while porting.** `Monk`'s Amok and Terror list is
`immunities()` upstream, not `resistances()` -- immunity nullifies where
resistance only halves. Written as resistances first and corrected against the
Java.

Deliberately left out, each marked at its call site: the Blacksmith quest
(`CavesLevel.assignRoomType`), the Imp quest (`Monk.die`), and the Fire and
Death weapon enchantments in `Elemental`'s and `DM300`'s immunity tables.

Verified by tests only: 22 new ones, with three mutations caught -- chasms cut
above a boss floor, the skeleton key no longer opening the chamber, and the
caves seeing as far as the floors above. The in-browser check could not be run:
the connected browser is a remote Windows machine, so `localhost` there is not
this one.

**Milestone reached (2026-12-17): the effects package is finished, and the
levels breathe.** `DeathRay`, `Swap`, `Enchanting`, `Degradation`,
`PurpleParticle`, `WindParticle` and `FlowParticle` close the package out.
`Level.addVisuals` finally has a caller, so chasms draw a draught, water
spilling into one draws a waterfall, the sewers' wall sinks dribble and ripple
the pool below, and the prison torches laid down two slices ago actually burn.

`WandOfDisintegration` and `WandOfReach` go from stubs that threw to working
wands, both back at their upstream drop rates. Only regrowth and flock are
still held at 0.

**A test that was a coin flip.** The first version of "disintegration hits
harder the more it catches" compared two noisy means with no margin, and passed
with the rule mutated out. Rewritten to zap one generated level 200 times per
case and assert a 1.1x margin, it now fails 3/3 under the same mutation and
passes 3/3 clean. Same lesson as the herbalism test: comparing two random means
without a margin is not a test.

**Prettier can silently undo an edit.** The `unportedWands` list in
`Generator.test.ts` had been reformatted onto one line, so an exact-string edit
against the multi-line form matched nothing and reported success. Matching by
regex and reading the line back is the fix -- the same trap the PORTING.md
tables have.

Still unported in this area: `Level.addVisuals` is complete, but
`WandOfRegrowth` and `WandOfFlock` remain stubs, and the `Lightning` bolt is
drawn while `RingOfElements`' full resistance table still waits on the
Warlock, the Eye and Yog.

Verified in-browser: a prison floor with a chasm feeling carried 3 Torch
emitters with their halos and 369 Wind emitters, and once the floor was lit
376 wind motes and 15 flame particles were alive in the scene graph. The motes
are too faint and sparse to freeze in a screenshot; the counts are the
evidence.

**Milestone reached (2026-12-16): the game has damage numbers.**
Most of the `effects` package is in: `FloatingText`, `Splash`, `Ripple`,
`EmoIcon`, `IceBlock`, `Halo`, `TorchHalo`, `Lightning`, `Wound`,
`CheckedCell` and the shared `Effects` sheet. Hits now show what they took and
spray blood, water ripples under anything that steps in it, sleeping mobs wear
Zs and alerted ones an exclamation mark, frozen ones turn blue and shatter when
they thaw, and a lit character carries a halo. `WandOfLightning` went from a
stub that threw to a working wand, and is back at its upstream drop rate.

**`Visual` collisions again, twice.** `Halo`'s `brightness` field and its
`point( x, y )` both collide with methods of the same name, so they became
`haloBrightness` and `pointAt`; `Lightning`'s `length` collides with Group's,
so it became `arcCount`. Same family as `MagicMissile.time` and
`Banner.bannerColor`.

**A new cycle shape.** `Splash` is imported _directly_ by `CharSprite` -- it is
not optional decoration, it is what a wound looks like -- so Splash itself must
not import `GameScene` or `DungeonTilemap`, both of which reach back to
CharSprite. Both go through `late` there. The rule generalises: anything
`CharSprite` imports directly inherits CharSprite's constraints.

**A bug the tests could not see.** `FloatingText` and `Ripple` are pooled by
GameScene and imported by nothing, so they load only because `registry.ts` says
so. Forgetting that line left `late.FloatingText` throwing the first time
anything was hit -- invisible to 733 passing tests, obvious one second into the
browser. `late.test.ts` now reads every getter on `late` after loading the
registry, which fails with the missing name.

Deliberately left out: the `Lightning` bolt now draws, but `DeathRay`, `Swap`,
`Enchanting` and `Degradation` are still unported, and `Level.addVisuals` still
has no caller, so the prison torches and sewer sinks remain terrain only.

Verified in-browser: hitting the hero floats an orange `17` above him -- orange
because `Char.damage` picks that above half health -- and striking a rat sprays
blood. `CharSprite.showStatus` returns early for an invisible sprite exactly as
upstream does, which is worth knowing before concluding the numbers are broken.

**Milestone reached (2026-12-15): the dungeon is twice as deep.**
Until now the game stopped at depth 5: `Dungeon.newLevel` threw past the Sewers.
The Prison is in -- `PrisonLevel` for depths 6-9, `PrisonBossLevel` for 10 --
with the four things that live there (`Shaman`, `Bat`, `Brute`, `Tengu`), their
sprites, `LightningTrap` and `SparkParticle`, and the Bestiary rows that spawn
them. A run now goes from the sewer grates to Tengu's arena.

**The arena is the interesting part.** Walking into the exit room seals it with
a locked door and wakes Tengu in the same breath; he is not placed at
generation, so the floor is empty until the hero crosses the threshold. The
door opens again only when his skeleton key hits the ground, which
`PrisonBossLevel.drop` watches for.

Deliberately left out, each marked at its call site: the `Lightning` bolt the
shaman throws (the effect is unported, the damage still lands), the shuriken
Tengu throws (needs `MissileSprite` and the missile weapons), the
`TomeOfMastery` he drops (needs the subclasses), and the Wandmaker quest. The
wall torches are ported as terrain but have no visual: `Level.addVisuals` still
has no caller.

**One upstream bug kept.** `PrisonBossLevel` stores its key-dropped flag under
`"droppped"`, with three p's. Copied as-is -- fixing it would make saves written
by this port unreadable by upstream, which is the one thing the save format is
supposed to guarantee.

Verified in-browser: depth 6 builds a real prison -- blue stone, dark water,
blood stains, a sign in the entrance room -- and the Prison chapter card shows
on arrival. The bestiary fields skeletons, a thief and a swarm there. Depth 10
builds the arena: one locked door, sixteen dead traps, an iron key in the
anteroom and nothing alive. Stepping inside spawns Tengu at 120/120 already
hunting; killing him drops the skeleton key and the locked door becomes an
ordinary one.

**Milestone reached (2026-12-15): the title screen is finished, and so is the
dashboard.** `AboutScene` fills the fourth button, `IntroScene` and `WndStory`
put the opening scroll back before a hero's first descent, and `Fireball` sets
the two torches burning at the corners of the banner. Every button on the title
now leads somewhere.

**Additive blending was already there.** Both the torches and the runes pulsing
over the banner need `glBlendFunc( SRC_ALPHA, ONE )`, which an earlier note here
called unexposed -- but `Emitter` had been doing exactly that swap for its light
mode all along. The signs overlay had been left off on a wrong assumption; it is
on now, and the note was wrong rather than the engine.

**WndStory's text is a hole, not ink.** The glyphs carry the parchment's colour
on the additive channels and subtract it on the multiply channels, so the text
shows whatever is behind the window rather than being drawn on top of the
scroll. Copied verbatim; it looks like a cut-out and is meant to.

`AboutScene`'s link opened an Android `ACTION_VIEW` intent upstream. Here it is
`window.open`, and only ever from the player's own tap.

Verified in-browser: the title burns at both corners with the runes breathing
through the letters; About shows the credits and the link under its flaring
icon; a first run opens the scroll, dismissing it starts the descent, and the
Sewers card follows on arrival -- once only, with the chapter recorded so it
does not return.

**Milestone reached (2026-12-15): badges are earned, not just displayed.**
One of the thirty-four validators was ported before this slice, so nothing in
play ever awarded a badge -- `BadgesScene`, `BadgeBanner`, `WndBadge` and the
badges tab were all display for something that never happened. Twenty-six are
ported now and wired to their call sites: the six tiered ones, the item-level
one, the four "all X identified" badges and the super badge over them, the six
deaths and YASD, the boss badges with their per-class tracking, the two ring
badges, and the no-killing, night-hunter and grim-weapon ones.

`PixelScene.showBadge` went with them -- the last `notPorted` in the UI -- so a
badge now swells out of the middle of the screen when it is earned.

**The tiered validators collapse into a table.** Upstream repeats the same
twenty-line block six times: four thresholds against one running total, each
awarded once, only the highest announced. Here that block is `validateTiers`
and the six callers are the thresholds. It is the one place in this port where
collapsing upstream's repetition was clearly right -- the bodies are identical
but for two numbers and a badge name, and six copies would have been six
chances to mistype a threshold.

Not ported, and still `skipped` at their call sites: `validateMastery` and the
per-subclass boss badges (need the subclasses), `validateRare` (needs the rare
mob variants), `validateVictory`, `validateHappyEnd` and `validateChampion`
(need the amulet and the win), and `validateAllBagsBought` (needs the bags
beyond the key ring).

Verified in-browser: with nine kills nothing happens, with ten the log says
"New badge: 10 enemies slain" and the badge swells out of the middle of the
screen; at fifty the second tier does the same.

**Milestone reached (2026-12-15): the four dead ends are open.**
`ScrollPane` and `BadgesList` were the one dependency standing under four
separate unported screens. With them in place: `WndRanking` (tapping a row in
the rankings), `BadgesScene` (the title's third button), `WndSettings` (the
title's cog and WndGame's first button) and `WndChallenges` (WndGame's second,
and the hero picker's shield). `CheckBox`, `WndBadge` and `BadgeBanner` came
with them, and `Badges.displayBadge` now shows a real banner: `PixelScene.showBadge` was the
last `notPorted` in the UI and only ever needed `BadgeBanner` to exist.

**No threads, so no spinner.** Upstream's `WndRanking` reads the saved run on a
background thread and spins an hourglass until it lands, then builds its tabs
in `update()`. The read is synchronous here, so the window is built in its
constructor and both the thread and the hourglass are gone. This is the first
place where losing Java's concurrency actually simplified a class rather than
costing something.

**Upstream's inner classes keep costing the same thing.** `ScrollPane`'s
`TouchController` and `BadgesList`'s `ListItem` both read their enclosing
instance's fields directly, which TypeScript cannot do -- it has no inner
classes, and no same-module access to private members either. Both now take the
owner as a constructor argument, and `ScrollPane.content`/`thumb` are public
rather than growing a set of accessors upstream never had. `BadgesList`'s
`ListItem.onClick( x, y )` is a hit test, not the Button hook of the same name,
so it is `onBadgeClick` here to stop it looking like an override of something
it is not.

**The highlight table was transcribed by hand and checked by script.**
`BadgeBanner.highlight` places one star per badge from a 63-arm Java `switch`
with heavy case fall-through. It is a `Record<number, [number, number]>` here,
and every entry was diffed against the Java source before committing: 63
entries, all matching, index 19 absent in both. The reference tree is
gitignored, so this check cannot live in the test suite -- it was a one-off.

**Two bugs that only looking found.** `WndRanking` drew all three of its tab
pages on top of each other: the port renames upstream's `add( Tab )` overload
to `addTab` -- `Group.add` already exists, and TypeScript cannot overload on
it -- and `addTab` is what registers the tab and calls `select( false )` so its
page starts hidden. Plain `add()` typechecks perfectly and leaves every page
visible. The same family of rename as `GameScene.addHeap`/`addBlob`: when
upstream calls `add` with something specific, check what the port named that
overload. And the hero picker's challenge shield was still a `skipped` -- the
WndGame and PrefsButton entry points got wired, that one was missed.

**The preload guard bit again**, exactly as rewritten two slices ago: it named
`BadgeBanner.ts needs Assets.BADGES` and `BadgesScene.ts needs Assets.LOCKED`
before either could fail in the browser.

Badges had no tests at all until now, despite `filtered`/`leaveBest` being the
subtle logic all three new views sit on. `badges.test.ts` covers the tier
collapse, the meta-badge split between the run list and the lifetime list, and
the games-played tiers.

`WndRanking`'s layout needs a GL context to test, but the load it depends on
does not -- and the load is the part that can be wrong. `death.test.ts` covers
the detail file directly: that one is written beside each record, that it reads
back the hero and the statistics the Stats and Items tabs show, and that it is
deleted along with the record the table drops. Writing that third test turned
up a collision worth knowing about: the file is named `game_<millis>.dat`, so
runs submitted inside one millisecond share a file. Upstream has the same
collision -- its clock ticks once a frame -- and neither reaches it in play,
where runs are minutes apart, so the naming is left as upstream has it and the
test advances the clock instead.

`WndChallenges` draws one checkbox per `Challenges.NAMES` entry and reads its
bit out of `Challenges.MASKS` at the same index. Nothing checks that pairing at
runtime, so a row added to one array and not the other would quietly tick the
wrong challenge. `challenges.test.ts` pins it, along with the round trip
through the single int the window builds and reads back.

Not ported yet: `IntroScene`, the `Fireball` torches on the title banner, and
`AboutScene` behind the fourth dashboard button.

**Milestone reached (2026-12-15): the game can be finished.**
`Hero.die` was the last stub standing between a run and an ending. It is whole
now, with `reallyDie` behind it: the map is revealed, the secrets in it are
discovered, bones are left for the next hero, the pack is identified and
scattered around the corpse, the GAME OVER card drops, and the save is deleted.
`Dungeon.fail` and `Dungeon.win` write the run to the rankings.

Ported with it: `Rankings` and `Rankings$Record`, `RankingsScene`, `Bones`,
`Ankh`, `WndResurrect`, `WndGame`, `ui/Banner`, `Hero.resurrect`,
`Belongings.resurrect`, `Belongings.identify` and `Badges.validateGamesPlayed`.
`GameScene.gameOver` and `bossSlain` show real banners now that `Banner` exists,
and the status pane's menu button opens `WndGame` instead of warning.

**The ankh is the interesting branch.** Death asks three questions in order: a
full dew vial drinks itself and the hero lives; failing that, an ankh in the
pack turns death into WndResurrect's offer, and the _level_ file is kept while
the _game_ file goes, so taking the offer can put him back on the same floor;
failing that too, the run ends. Turning the offer down, or leaving the game
with it still open, submits the run — `Dungeon.saveAll` finishes a pending
death rather than letting a dead hero linger.

**Headless construction.** Three new call sites had to build their visuals
inside the scene guard rather than before it: the two banners and WndResurrect
all reach for a texture as they are constructed, and a test run has no GL
context. Upstream never notices, because it only ever reaches them with a live
scene. The rule for the port: if a static scene helper builds a Visual, build
it inside the `scene !== null` check, not outside.

**`registerInnerClass` paid off again.** Nothing new was needed for the death
path's buffs: the ring and wand buffs written into a save on the way to the
rankings are the same ones the previous slice taught Bundle to name but not
rebuild.

Not ported yet: `WndRanking`, the per-run detail window behind a rankings row.
It needs `BadgesList` and `ScrollPane`, neither of which exists; tapping a row
shows WndError's "No additional information" for now, which is also what
upstream does for a run whose detail file is gone. `WndSettings` and
`WndChallenges` are still `skipped` behind WndGame's first two buttons.

Verified in-browser: a warrior died to a rat, the map went from 40 visited
cells to 547, his pack landed on the floor beside him, GAME OVER dropped, and
his save vanished while `bones.dat` and `rankings.dat` appeared. The menu then
offered Start New Game and Rankings, and the rankings table showed the run with
its tomb, its flare and its class icon -- still there after a page reload. With
an ankh in the pack the same death raised WndResurrect instead; accepting it
brought the hero back at the entrance, 20/20, gold zeroed, pack empty, weapon
and armour still on.

**Milestone reached (2026-12-15): the game can be started.**
`TitleScene` and the real `StartScene`, with `Archs`, `BannerSprites`,
`ExitButton` and `PrefsButton` under them. `main.ts` no longer hard-codes a
warrior and fakes the start button: it boots the title, and Play leads to the
hero picker, New Game and — when that class has a run going — Load Game with
its depth and level. All four classes are reachable at last, which is the
first time the mage's wand and the rogue's ring can be seen without editing
source.

Not ported yet: `WndClass` (tapping the class already selected), `WndChallenges`,
`IntroScene`, the `Fireball` torches on the banner, and the three dashboard
destinations that have no scene — badges, rankings, about. Each is a `skipped`,
not a crash.

**A rogue could never save.** He starts wearing a Ring of Shadows, whose buff
is a non-static inner class upstream — `RingOfShadows$Shadows`. Java writes
such a class out happily and simply fails to rebuild it on load, which is why
upstream's loader drops it and the ring re-attaches a fresh buff when equipped.
This port was stricter: `Bundle.wrap` refused to _write_ an unregistered class,
so `saveGame` threw, swallowed its own exception, and wrote no file at all.
Every ring and every wand had the same hole. `registerInnerClass` now names
these on the way out while leaving them unbuildable on the way back in, which
is exactly Java's behaviour. 628 tests had nothing to say about it; starting a
rogue and pressing save found it in a minute.

**Visual `.width` is not `width()`.** Upstream's `width()` and `height()`
multiply by scale; this port renames them `getWidth()`/`getHeight()` and leaves
`.width`/`.height` as the raw glyph metrics. Reaching for the fields where
upstream called the accessor put the buttons' secondary labels outside their
buttons. When porting layout code, every `width()` in the Java is `getWidth()`
here — the fields only match when the scale is 1.

**The preload guard was rewritten.** It used to enumerate call shapes
(`setTexture(Assets.X)`, later `super(...)` and `new Image(...)`), and still
missed `Archs` handing `ARCS_BG` to a `SkinnedBlock`. It now reads `Assets.ts`,
takes every constant whose value ends in `.png`, and requires any module naming
one to have it in `PRELOAD` — keyed on the asset being an image rather than on
how it is passed. It also follows `PixelScene.FONT_ASSETS`, which `PRELOAD`
only pulls in through a spread.

Verified in-browser: the title screen draws and scrolls; Play opens the picker;
a mage starts with his wand at 3/3 in the quickslot; a rogue starts with a Ring
of Shadows+1 equipped; saving and returning to the title shows Load Game with
"Depth: 1, level: 1"; and loading it brings the rogue back with the ring on,
the Shadows buff rebuilt, and stealth working.

**Milestone reached (2026-12-14): the plants.**
All eight plants, their seeds, and the machinery under them: `Level.plants`
with `plant` and `uproot`, `PlantSprite` (which grows on couching and fades on
withering), `Barkskin`, and the `ConfusionGas` blob Dreamweed needed. Seeds are
rollable, throwable and plantable; thrown onto an alchemy pot a seed lands as
an item instead of growing, as upstream.

This closes the seed half of trampling high grass, so `RingOfHerbalism` now has
its full consumer, and it fills `Generator`'s last empty row but one — only
MISC is still bare. Earthroot's herbal armour and Barkskin are wired into
`Hero.defenseProc` and `Hero.dr`.

Each seed registers under its Java nested name (`Firebloom$Seed`), as
`Journal$Record` already did — unlike `Wand.Charger` and `Ring.RingBuff`, these
are _static_ nested classes upstream, so saves really do carry them.

**Three cycles in one slice, all the same shape.** `Seed extends Item` and
`Plant` needs `Buff`, so anything that drags the plants into `Item`'s or
`Actor`'s import graph catches a base class mid-definition:

- `Plant.wither` calls `Generator.random('SEED')` while `Generator` lists the
  seeds — a plain two-way cycle. `Plant` reaches it through `late.Generator`.
- `HighGrass` wanted `Generator` for the same drop, which put
  `Level -> HighGrass -> Generator` inside `Actor`'s graph. `late` again, as
  `Level` itself already does.
- `Generator` cannot import the seeds at all (`Actor -> Mob -> Generator`), so
  `plants/PlantKinds` fills the SEED row through a new `Generator.fillCategory`,
  and `registry` loads the plants last.

**The preload guard had a hole, and this slice found it.** `PlantSprite` names
its sheet as `super(Assets.PLANTS)` rather than `setTexture(...)`, and
`preload.test.ts` only scanned for the latter — so `plants.png` was missing from
`PRELOAD` and the game threw on the first plant, exactly the crash that guard
exists to prevent. The scan now covers `super(Assets.X)` and
`new Image(Assets.X)` too; removing `PLANTS` again makes it name the file.

Verified in-browser: five plants couched around the hero and drew from
`plants.png`; sungrass healed a tenth of full health a tick, earthroot gave
armour equal to full health that soaked a blow, firebloom lit a real fire,
rotberry gassed and rooted the hero and left a seed, fadeleaf teleported him,
and as a Warden he took barkskin that raised damage reduction from 2 to 8.

Still not ported then: the alchemy pot (since ported, 2026-12-22) and the Warden
subclass beyond the barkskin hook (since ported).

**Milestone reached (2026-12-14): dew, and a scroll that works again.**
`ScrollOfRecharging` was the last thing the wands slice left dangling — it
read, said nothing happened, and stopped there. `Belongings.charge` and
`discharge` are ported, so it fills the pack's wands now.

With them, the dew pair: `Dewdrop` and `DewVial`. Dew heals when the hero is
hurt and goes into the vial when they are not; a full vial glows, and drinking
it back heals by its volume. The sewers place the vial again, a trampled tuft
of grass can shake a drop loose — likelier under a ring of herbalism, which is
that ring's consumer — and dew boils off when a heap burns, and sits at the
bottom of a heap so the real loot is picked up first. `LeafParticle` and
`ShaftParticle` came with them, which also gives `MagicMissile.foliage` its
real particles instead of falling back to blue light.

Still not ported: the seed half of trampling grass (it needs the plants
package) and the Warden's barkskin.

**The dew pair taught the cycle rule a new way.** Both extend `Item`, and the
level graph reaches them — `Item -> Dungeon -> Level -> HighGrass` — so a
plain import had `DewVial extends Item` evaluating while `Item` was still
being defined, and `imports.test.ts` failed six modules with "Class extends
value undefined". Heap, HighGrass, SewerLevel and Dewdrop itself all reach
them through `optionalLate` instead. The rule that catches this early: if a
new class extends `Item` and anything on `Item`'s own import path wants it,
it has to be reached late.

Verified in-browser: a trampled tuft dropped dew with leaf particles flying,
picking it up healed by exactly its formula, ten drops filled the vial and
made it glow, drinking it back healed, and a scroll of recharging refilled a
drained wand.

**Milestone reached (2026-12-14): rings.** All twelve, and the `Ring` spine —
gems instead of names until a ring has been worn long enough, two fingers with
a window to choose which ring comes off, and a `RingBuff` on the wearer that
is the whole mechanism: nothing reads the ring, the code that cares looks for
the buff.

Which meant the slice was mostly spent in the consumers, and nine `skipped()`
placeholders that had been waiting for it are now gone: `Wand.power` (power),
`Hero.spend` (haste), `Hero.attackSkill` (accuracy), `Hero.defenseSkill`
(evasion), `Hero.stealth` (shadows), `Hero.search` (detection),
`Hero.defenseProc` (thorns), `Regeneration` (mending), `Hunger` (satiety), and
the duration of Burning, Poison, Paralysis, Frost, Slow and Vertigo
(elements). The rogue starts wearing its upgraded ring of shadows again, and
the ring gems now survive a save.

The buffs sit below the rings in the import graph — Char imports the buffs,
and Ring imports Char — so they reach the ring classes through `optionalLate`
rather than importing them. A build without the rings simply finds nothing.

Verified in-browser: two rings went on through the real EQUIP path, a third
opened the "Unequip one ring" window, choosing one swapped it out and the
buffs followed. A level-4 ring of elements cut Slow's duration from 10 to
6.67, which is its formula exactly. A save round-trip brought both rings back
with their buffs rebuilt.

**Milestone reached (2026-12-14): wands.** The `Wand` spine is ported — woods
instead of names until a wand is used often enough, charges that come back on
their own through a `Charger` buff (faster for a mage), `Ballistica` targeting
through the cell selector, and `MagicMissile` bolts with their particles. Eight
of the thirteen wands work: magic missile, firebolt, poison, teleportation,
blink, slowness, amok and avalanche. The mage starts with the wand of magic
missile again, and the wand woods now survive a save. Two buffs came with them,
`Slow` and `Vertigo`, and `Char.spend` and `Char.move` honour them.

The remaining five — lightning, disintegration, flock, regrowth and reach —
are real classes in `WandKinds`, so they still take a wood and a save still
round-trips them, but `onZap` throws, and their probability in the WAND table
is 0 so they cannot drop. Restoring one means restoring its number; upstream's
full row is in the comment there.

Verified in-browser: a firebolt zapped through the cell selector spent a
charge, flew as a bolt of flame, damaged the rat it hit, set it burning and
left fire on the ground — and stopped at a wall, and at the first creature in
the way, exactly where `Ballistica` said it would.

**Milestone reached (2026-12-14): the Sewers have secrets.** Nine of the
fourteen special rooms now paint themselves: a treasury of gold behind a locked
door with a mimic among the chests, a crypt whose tomb lets wraiths out, a
flooded pool patrolled by giant piranhas, a library walled with bookshelves, a
storeroom behind a barricade, a trap floor to cross, a vault, a hall of statues
with one statue alive in it, and a weak floor that drops the hero onto the pit
room waiting below. Iron and golden keys are placed by the rooms that need them.
Verified by generating levels with each type forced and reading the painted room
back off the level (`levels/specials.test.ts`), and then in-browser: the statue
woke when struck, fought with its knuckleduster and dropped it; a piranha hauled
out of the water died and left mystery meat; a treasury chest announced "This is
a mimic!" and bit; and a tomb let four wraiths out around the hero.

**Milestone reached (2026-09-21): the dungeon fights dirty.** Gas clouds
spread and thin out, fire burns down grass and spreads along it, and both are
drawn by their own emitters. Traps mean something again: step on a toxic plate
and a green cloud fills the room; a fire plate sets the grass, and you, alight.
Verified in-browser — a hero stood in his own fire until the log read "You
burned to death...", which is `Hero.Doom` reporting through `Burning`.

**Milestone reached (2026-09-15): a HUD.** The game is playable without a
console: health, experience, depth and buffs up top; the log over the toolbar;
wait, search, examine, backpack and quickslot along the bottom; tags for
enemies in view, loot underfoot and interrupted actions; and a backpack window
whose items open their own window of actions.

**Milestone reached (2026-09-14): a furnished dungeon.** Levels generate with
gold, chests and gear in them; the hero picks items up into a backpack (gold
goes straight to the purse), wields and wears what he finds, and gnolls drop
their gold. A new warrior starts with a short sword and cloth armour — the same
fight that killed him bare-fisted now costs him 2 HP.

**Milestone reached (2026-09-12): mobs fight back.** A generated level comes
populated; rats sleep until they notice you, hunt, attack, die and are replaced
by the respawner, and the hero earns experience for the kill. The hero fights
bare-fisted (1 damage) until the items package lands.

**Milestone reached (2026-09-11): a walkable level** — the vertical slice's
goal. `pnpm dev`, then tap to walk. Demo controls: drag or two-finger scroll to pan, pinch or wheel to zoom;
R new level, 1-4 depth, M toggle map reveal.

**Milestone reached (2026-09-10): a generated level on screen.** `pnpm dev`
shows a real Sewers level through the ported GameScene. Demo controls, which
stand in for the unported CellSelector: R new level, 1-4 depth, M toggle map
reveal, drag or arrows to pan, wheel to zoom.

**Milestone reached:** the engine runs. `src/main.ts` boots a scene exercising
bitmap fonts, nine-patch chrome, a gradient texture, a `TextureFilm` sprite
animation, an `AlphaTweener` fade, additive-blended particles, touch input,
sound effects and looping music — verified in-browser, no console errors.

### Strategy: vertical slice

`Actor`, `Char` and `Level` turned out to sit in one mutually-recursive cluster
whose closure is ~40k lines — most of the game. No ordering ports them with a
green typecheck, so the plan changed (2026-09-07): **port every file in the
cluster at its real path and shape, but implement only the paths the current
milestone needs.** Everything else was an explicit stub, deliberately loud
rather than a plausible default, because a forgotten stub is the main risk of
this approach:

- `notPorted( what )` — **throws**. For paths that must not be reached yet.
- `skipped( what )` — warns once, then continues. For per-turn or per-frame
  hooks the slice can safely skip.

`pnpm stubs` lists every one with its file and line. The count peaked at 191
open (2026-12-14) and was burned down to none: there is no `notPorted` left.

### Where it stands (2026-12-23)

**Every one of upstream's 505 source files has its port**, at its real path and
with its real shape, and the game plays from the title screen to the sunrise.

What `pnpm stubs` still lists is deliberate:

- Four guards, which fall back with a warning rather than fail level
  generation if a module is missing from the registry: an empty
  `Generator` row (two calls), a room type without a painter, and the trap
  module not loaded. None fires in a normal run.
- `WndSettings`' immersive mode, an Android-only window flag with no web
  counterpart.

The stale "not ported" notes that the slices left in file headers were
swept on 2026-12-23. That sweep also turned up three gaps with no stub to
flag them, all fixed:

- the buff announcements: the status text over a creature for slow, cripple,
  bleeding and dizziness, and the hero's messages for weakness, fury, charm, a
  limp, bleeding and dizziness, and the torch halo when a light is lit (it
  only showed after a reload);
- a seed falling through a chasm, which is now planted below;
- `Bestiary.isBoss`, which always answered no. So a Scroll of Wipe Out
  would have killed Goo, Tengu, DM-300, the King or Yog outright, and a hero
  killed by one died with the ordinary epitaph.

Further work would be verification rather than porting: longer play-throughs
in the browser, deeper floors especially, which the tests reach only by
generating them.

### Tests

`pnpm test` — 1167 tests, ~6s. `pnpm stubs` — the open-stub ledger. Coverage is deliberately thin and aimed at logic that is
easy to get subtly wrong and cheap to pin down: `Highlighter`'s mask indexing,
the `java/lang` shims (`idiv`, `toInt`, `format`), `Utils.indefinite`'s vowel
rule, `BArray`'s fill-or-allocate contract — and level generation and
population, checked by generating hundreds of real levels and asserting
invariants (`SewerLevel.test.ts`, `levels/mobs.test.ts`). Rendering is verified by running
the demo scene in a browser, not by unit tests.

---

## Divergences

Everything here departs from upstream 1.9.1 on purpose, as a web addition or
change. The faithful port is the tag `v1.9.1-port`.

### Input (2026-12-29)

- **Keyboard play** (`scenes/KeyBindings.ts`, new; GameScene's key
  listener). Arrows and the keypad step, diagonals included, with Num Lock on
  or off; Space, the full stop, keypad 5 and its dot wait; Z rests; S searches;
  I opens the pack; X examines; 1 and 2 use the quickslots
  (`QuickSlot.use`). A key steps through the cell selector, so while a wand or
  a throw waits for a cell it aims at the cell next to the hero. Keys act only
  when the hero is ready, as the toolbar's buttons do, and an open window takes
  every key first. A key held with Ctrl, Cmd or Alt is left to the browser
  (`Keys.fromEvent`).
- **The key map** (`watabou/input/Keys.ts`). Upstream knows only BACK, MENU
  and the volume keys; the rest of the keyboard now maps onto Android's own
  key codes.
- **The wheel** (`watabou/input/Wheel.ts`, new; CellSelector). A mouse wheel
  steps the zoom a level a notch, a trackpad pinch zooms smoothly and settles
  on a whole level, and a two-finger scroll pans; zoom is saved as a pinch's
  is. This was demo scaffolding in `main.ts` and is now part of the engine.
- **Demo shortcuts** in `main.ts` moved onto Alt and into dev builds only.

Found on the way, and not a divergence: upstream's `GameScene.onBackPressed`
(cancel what is pending, or else open the menu) and `onMenuPressed` (open the
pack) had never been ported, so Escape in the dungeon did nothing. Both are in.

### Rendering (2026-12-29)

- **Fullscreen** (`Game.setFullscreen` / `isFullscreen`, new;
  `PixelDungeon.immerse` / `immersed`). Upstream's "Immersive mode" box (an
  Android window flag) is now "Fullscreen", through the browser's Fullscreen
  API; it is enabled wherever `document.fullscreenEnabled`. The preference is
  stored as upstream stores it, but the box shows the page as it is, since a
  browser enters fullscreen only on a click. The automated Chrome used for
  checks refuses fullscreen to every caller ("not granted"), so this was
  checked by tests only.
- **Measured, and left alone.** With fire and two gases burning on depth 1, a
  frame takes about 52 draw calls (25 idle) and holds the 60 Hz vsync with a
  p95 of 17.5 ms, so the renderer is not batched further. Pause on a hidden
  tab and `devicePixelRatio` changes were already handled (`Game`).

### Saves (2026-12-29)

- **IndexedDB** (`java/files.ts`). Files live in an IndexedDB store, not
  `localStorage` (about 5 MB, which a long run's floors can fill). `initFiles`
  loads them all into memory while the textures load (`main.ts`); reads come
  from memory, and writes go to memory at once and to the store behind it, so
  every upstream call site keeps its synchronous `openFileInput` /
  `openFileOutput` shape. Saves an older build left in `localStorage` move
  across on the first load, and if IndexedDB can't be opened, files stay in
  `localStorage` as before. `flushFiles` waits for the writes in flight.
- **Export and import** (`SaveTransfer.ts`, new; two buttons in the title's
  settings). Export downloads every file (games in progress, rankings, badges)
  as one `pixel-dungeon-saves-<date>.json`, tagged with the format, its
  version and the game's. Import picks such a file, asks before replacing
  everything, then reloads the page once the files are written. A file that
  isn't one, or comes from a newer format, is refused before anything is
  touched. Preferences are not included; they stay with the browser.
- Checked in the browser: the depth-1 save moved out of `localStorage`, loaded,
  and a step taken was saved back to IndexedDB. The two buttons were not
  pressed there: one downloads a file and the other opens the system file
  picker. Tests cover both paths.

### Determinism (2026-12-29)

- **Seeded `Random`** (`watabou/utils/Random.ts`). With nothing pushed it
  draws from `Math.random()`, as upstream. `pushGenerator(seed)` /
  `popGenerator` (or `withSeed`) put a seeded source (sfc32) on top;
  `deriveSeed(seed, part)` splits a run's seed into one per part.
- **A run's seed** (`Dungeon.seed`, `Seed.ts`, new). Every run gets one and
  saves it under `seed`; a save without one (upstream's, or older) takes a
  fresh one for the floors to come. The item names (scroll labels, potion
  colours, wand woods, ring gems), the special rooms' order and each floor's
  build (`level.create()`) draw from their own derived seed, so what happens
  between floors (fights, particles) can't shift them. Same seed and same
  choices, same dungeon; floor 1 is always the same, and later floors also
  depend on what the run has done so far (items found, quests), as in later
  Pixel Dungeon forks. Shown as a six-character code in the hero window's
  stats; a page opened with `?seed=CODE` (or any text) starts every new run
  on that seed.
- **Two upstream leaks closed**, which made a seed give different floors run
  to run: `Room.SPECIALS` keeps the order the last run left it in
  (`useType`), so a new run restores `Room.SPECIALS_ORDER` before shuffling;
  and `Patch` reuses static buffers whose border it never writes, so the last
  floor's edge fed into the next one's water and grass. It now clears it
  (the border is wall on every level).
- `RegularLevel.split` called `Math.random()` directly upstream; it goes
  through `Random.Float()` now, the same draw.
- Checked by tests: the same seed gives the same floors to depth 12 on four
  seeds, whichever class plays, and unseeded draws between floors change
  nothing.

### Audio (2026-12-29)

- **The unlock re-arms** (`watabou/noosa/audio/context.ts`). When the browser
  suspends or interrupts the context on its own (iOS on a call or an app
  switch), the next gesture starts it again; a resume the browser refuses
  waits for one too. The game's own pause (a hidden tab) holds through clicks.
- **No late bursts** (`Sample.play`). A sound asked for before any gesture,
  or with the game in the background, is dropped (-1, as for an unloaded
  sample) instead of waiting on the suspended context and playing late with
  every other such sound at once. A gesture made before anything listened
  still counts, through `navigator.userActivation`.
- `Sample.load` does nothing headless, so tests no longer log failed fetches.
- **One tune at a time** (`Music`, 2026-12-30). Upstream's `stop()` is
  `player.stop()`; here it cleared the element's `src`, and the browser fires
  `error` for that a moment later. Its handler nulled `player` -- by then the
  next tune's -- so the next `play` (the title's, back from a game) started a
  second element while the first played on. The handler is detached before
  the stop, a late one only clears `player` if it is still its own, and the
  source is removed (`removeAttribute`), which fires no error. `Music.test.ts`.

### Web platform (2026-12-29)

- **Saves survive closing the page** (`java/files.ts`). An IndexedDB write
  finishes after the call returns, and a reload during it lost the run (found
  in the browser check: a reload after the save-on-hide left the store
  empty). Each write is now first journalled to `localStorage`,
  synchronously, and the entry is cleared once the store has it; `initFiles`
  applies leftover entries as the newest data. `Game` also pauses (so saves)
  on `pagehide`, guarded against pausing twice, and resumes on a `pageshow`
  from the back-forward cache.
- **Installable, and offline** (`public/manifest.webmanifest`, `public/sw.js`,
  `web/platform.ts`, new). A manifest with upstream's launcher icon (192, and
  512 padded with nearest-neighbour scaling), and a service worker,
  registered in production builds only: pages network-first, everything else
  from the cache, refreshed behind. Checked: after one load it controls the
  page and caches the game's 132 files.
- **Persistent storage** is asked for once, on the first save into IndexedDB
  (`navigator.storage.persist`), so the browser keeps the saves when short of
  space. Firefox asks the player; a moment they know why.
- **A message when the game can't start** (`showStartupFailure`): without
  WebGL 2, or if loading fails, the page says why instead of staying black;
  and a `<noscript>` line. `index.html` gains the theme colour, icons and
  app-capable tags.

- **Bundle** (`vite.config.ts`, 2026-12-31). The engine (`src/watabou`,
  `src/java`), which imports nothing of the game's, is its own chunk (about
  80 kB), cached across builds that change only the game. The game stays
  one chunk (about 780 kB, 215 kB gzipped): its modules are tied in cycles,
  and split they would run in another order. The warning limit sits at
  1000 kB to match. Three dynamic imports of modules loaded anyway
  (`ReplayHost`, `TitleScene`) are static now, which clears Vite's warnings.

### Quality of life (2026-12-30)

ROADMAP.md item 2, in parts.

- **Message history** (`windows/WndMessages.ts`, new). `GameLog` keeps the
  last 200 messages of a game (`GameLog.history`), each as shown (colour,
  capital, full stop; `GameLog.parse`, split out of `onSignal`), wiped with
  the log at a new game or a restore. L, or Messages in the game menu, lists
  them in a scroll pane opened at the newest. Not saved: a restored game
  starts an empty history, as its on-screen log does.
- **Auto-explore and travel** (`actors/hero/Explore.ts`, new). E explores:
  each frame the hero is ready (`GameScene.update`), he is sent, as a tap
  would send him, to the nearest item in view or else the nearest known
  walkable cell beside unknown ground (breadth first). It stops when a
  hostile monster is in view, he is hurt, the floor changes, someone stands
  where he would go (exploring never attacks), nothing is in reach, or the
  player presses another key or taps; E again stops it. A cell he cannot
  get to (someone in a corridor) is passed over, and an item he could not
  pick up is not gone back to. Visible enemies are counted afresh from
  `Dungeon.visible`: the hero's own list is refreshed only when he acts,
  and `Level.fieldOfView` is shared with the monsters' sight. D and U walk
  to known stairs and take them, as a tap on them does.
- **Remappable keys** (`scenes/KeyBindings.ts`, `windows/WndKeys.ts`, new
  window). The bindings are a table, action to keys (`DEFAULT_KEYS`), with
  the player's changes kept in the preferences (`keymap`) and laid over the
  defaults action by action, so a new action keeps its keys. Settings,
  Controls lists each action; choosing one waits for a key (Esc cancels,
  Clear empties it) and a key taken from another action says so. Esc and
  the menu key can't be bound. The defaults are the keys as they were.
- **Gamepads** (`watabou/input/Gamepads.ts`, new). Polled once a frame in
  `Game.stepFrame`, pads in the standard mapping send keys: the d-pad and
  left stick the arrows (diagonals as Home/PgUp/End/PgDn), repeating while
  held; B is BACK and Start MENU; the other buttons send codes of their own
  (`Keys.PAD_0` + n), bound by default (A wait, X search, Y pack, LB/RB the
  quickslots, LT examine, RT explore, Select messages, L3 rest, R3 stairs
  down) and remappable like keys.
- **Windows without a pointer** (`ui/WindowFocus.ts`, new). In any window
  the arrows (so the d-pad) outline the nearest button that way, and Enter,
  Space or pad A press it (`Button.press`); Esc or B closes, as before.
  Buttons inside scroll panes (the catalogue, the journal) are not reached
  yet: they sit under a camera of their own.
- **Large log text and a colour-blind palette** (`ui/Accessibility.ts`,
  new; two checkboxes in Settings, in a run and on the title). Large text
  draws the game log and the message window at size 9 rather than 6: sizes
  pick a font and a whole-number scale for the zoom, so 7 and 8 can look
  the same as 6 (at zoom 7 they do), while 9 is larger at every zoom text is
  drawn at. The palette swaps the meaningful colours -- `CharSprite`'s
  POSITIVE, NEGATIVE, WARNING and NEUTRAL, now getters, and the monster
  health bar's -- for colours after Okabe and Ito's: sky blue, a deep
  vermilion (theirs, 0xd55e00, sat too near the orange), orange and yellow.
  `Accessibility.test.ts` simulates protanopia and deuteranopia (Viénot,
  Brettel and Mollon) and holds every pair apart; upstream's green and
  yellow all but merge for protanopes. Either change shows at once: the log
  rebuilds itself, recolouring what it already shows. Only the log and the
  message window grow; window text keeps upstream's sizes, which its
  layouts are built around.
- **Fixed:** the title settings' Mods button hid its window before adding
  the new one to the window's parent, which `hide()` had just cleared, so
  it opened nothing.

### Keys, held (2026-12-30)

- **A step key held walks on** (`GameScene.walkOn`). Upstream reads a key
  press once. The browser repeats a held key after its own delay, and the
  repeats land mid-step, where the cell selector, disabled, cancels them: a
  held arrow took one step. Now `Keys` keeps the keys down (`isHeld`, marked
  `Key.repeat`; cleared when the page loses focus), the scene drops the
  repeats of a step key, and after a quarter second down (`Game.elapsed`,
  so a replay walks the same) each frame the hero is ready takes the next
  step -- not under a window (`Window.open`, new), not while aiming, not
  onto stairs (a press takes them), and not past a new enemy in view, which
  stops it as it stops exploring.
- **Strike nearest** (`GameScene.strikeNearest`, key A, rebindable). Does
  what tapping the attack button does: the button's target if it is beside
  the hero, else the nearest beside him, diagonals and all; with none
  beside him, he walks to the nearest he can see.
- **Version** (`src/version.ts`, new). The title shows the web port's own
  version (`package.json`, now 1.0.0) beside the game's, and About says it
  is a port, with the build's commit. `Game.version` stays `1.9.1`: saves,
  replays and exports are stamped with it.

### Mod-author tools (2026-12-30)

ROADMAP.md item 1; the players' and authors' guide is MODDING.md.

- **TypeScript mods** (`content/modTypes.ts`, `scripts/compileMod.ts`, new;
  `examples/mods/packrats.ts`). `pnpm mod build` strips a `.ts` mod's types
  with Vite's esbuild (`transformWithEsbuild`; no new dependency, no
  bundling) after checking it; `pnpm mod check` takes `.ts`; the dev server
  serves `?devmods=x.ts` compiled. `pnpm typecheck` checks the examples too
  (`examples/mods/tsconfig.json`), the deploy runs `mod check` on them, and
  `exampleMods.test.ts` fails while `packrats.js` is behind its `.ts`.

- **Schema** (`content/mod.schema.json`, generated; `scripts/schema.ts`,
  `scripts/mod-schema.ts`, new). Generated from the `ModFile` type (a
  `ModDef` less its code, plus `$schema`) with `ts-json-schema-generator`;
  `modSchema.test.ts` fails while the file is behind the types. The build
  and dev server serve it at `/mod.schema.json` (a Vite plugin).
- **Shape check** (`content/schemaCheck.ts`, new). A small checker for the
  part of JSON Schema the generator writes. `Mods.check` runs it first, so
  an unknown or misspelt key, a string for a number or a short range is
  refused with its path and, for a key, the nearest one it may have meant.
  Before, unknown keys were ignored.
- **`pnpm mod check`** (`scripts/mod.ts`, new; run through `vite-node` for
  the `@/` paths). Installs each file into a throwaway store as the game
  would; `Mods.gameImage` looks in `public/assets` instead of the texture
  cache.
- **Dev mods** (`content/DevMods.ts`, new; a Vite plugin). `?devmods=` names
  files in `PD_MODS_DIR` (default `examples/mods`), served by the dev
  server at `/__devmods/<name>` (bare names only) and watched; a change
  sends `pd:mod-changed` over Vite's socket and the page resets the content
  and applies installed and dev mods again. `Mods.apply(mod, dev)`: a dev
  mod's classes take over their names (`replaceClass` in the registry) and
  it is kept out of `Mods.active()`, which saves record. A save's needed
  mods may be met by dev mods (`Mods.present()`), and a game remembers the
  mods it was loaded with (`Dungeon.modsLoaded`) so saving it again keeps
  them.
- **Dev console** (`src/dev/`, new; dev server only, loaded by dynamic import
  so the build carries none of it). Spawning places monsters on open cells
  around the hero, nearest first, through `GameScene.addMob`; giving
  collects into the pack or drops at the hero's feet.

### Content as data (2026-12-29)

The plan, built in slices: every number and string as data; a library of
named behaviours (AI modes, on-hit effects) that data-only mods compose new
enemies from; player-loaded mods (JSON) laid over the defaults; and, as a
separate opt-in tier, code mods (an ES module registering behaviour
classes), which run with the game's full access and so ask for explicit
consent. Saves and rankings record the mods a run used. All of it is
built; players' guide: MODDING.md.

- **Mobs** (`content/types.ts`, `content/Content.ts`, `content/mobs.ts`,
  new). Each of the 46 mobs and NPCs has an entry: name, description,
  sprite, HP, defence, attack, damage range, armour, attack delay, speed,
  flight, starting state, XP and level cap, loot, resistances, immunities.
  `Mob.useDef(id)` takes them, a subclass's entry over its parent's
  (Acidic over Scorpio), and `Mob`'s base `damageRoll`, `attackSkill`, `dr`,
  `attackDelay`, `description`, `resistances` and `immunities` read them.
  What changes in play (Brute enraged, Piranha's HP by depth, Statue's
  weapon, Bee's own wandering state) stays in the class; `params` and
  `Mob.param` are there for such numbers to move as their behaviour does.
  The entries were generated from the classes by a script that checked each
  value against the snapshot.
- **Classes are named by upstream path** below `com.watabou.pixeldungeon`
  (`items.Gold`, `actors.buffs.Poison`, `sprites.GnollSprite`) and resolved
  through the class registry; the 53 sprite classes now register there too,
  and `registry.ts` loads them. `Mob.spriteClass` resolves a sprite named in
  data on first use.
- **Items** (`content/items.ts`, new). What 121 item classes set in their
  constructors and return from constant methods is data: name, picture (by
  its ItemSpriteSheet name), description, flags, price (whole or each), and
  the tier, accuracy, delay and strength melee weapons and armor are built
  from, and missile damage. Each class calls `useDef('<id>')` after
  `super()`, ids being class paths (`items.weapon.melee.Sword`,
  `plants.Firebloom.Seed`); a subclass's entry is laid over its parent's,
  held aside in a WeakMap rather than a field. Where a parent keeps a
  formula (a weapon's tier price, a ring's description), it yields to an
  entry that sets the value. Mods can change items (`items` in a mod), not
  add them: what an item does is code. Text built in code (a seed's "seed
  of ...", `TXT_` constants) is the strings slice. `items.snapshot.test.ts`
  freezes all 118 items as ported -- fields, text, prices, stats, actions,
  damage rolls -- and is unchanged.
- **Text** (`content/text.ts`, `content/Strings.ts`, new). The game's
  774 strings are data, keyed by where each lived: the named `TXT_`
  constants (`windows.WndSettings.TXT_MUSIC`; a class's name is added where
  it differs from its file's), text returned inline by text methods (tile
  names and descriptions keyed by their case, `levels.SewerLevel.tileName.WATER`;
  status names, dodge verbs, item info), log lines and status pop-ups
  (`...log1`, `...status1`), info built up line by line (`...part1`), and
  the tables: badge descriptions (`Badges.<NAME>`; the table keeps picture
  and flag), death messages, class perks, signpost tips and story chapters.
  Everything is read when shown -- statics are getters, module constants
  and tables functions -- so a mod's text is the one shown. Mods replace
  text by key (`strings` in a mod), which makes a translation a mod; a
  replacement must keep the original's `%s`/`%d` placeholders in order.
  `Strings.test.ts` checks every key the code reads exists and every key is
  read. Still in code: text built from other values (a seed's "seed of
  ..." name, sentences assembled around numbers).
- **Sprite frames** (`content/sprites.ts`, new). 43 mob sprite classes
  take their texture, frame grid and animations (by field: `idleAnim`,
  `kickAnim`, ...) from data through `CharSprite.useLook(id)`; what a sprite
  does besides -- clones of an animation, zaps, particles, a random start
  frame -- stays in its class, which reads a set animation through
  `anim(field)`. The hero's and its mirror image's sprites pick their sheet
  by class and stay in code. Mods re-cut an upstream sprite (`sprites` in a
  mod), naming only what changes, and can point it at a mod image.
  `sprites.snapshot.test.ts` records every mob sprite's texture and frames
  headless (stand-in textures the size of the real pictures) and is
  unchanged.
- **Code mods** (`content/ModApi.ts`, new). A `.js` ES module exporting
  `mod` (what a JSON mod holds, less its format) and `register(api)`. Its
  code runs only after the player has read a warning that it has full access
  to the page and chosen to run it; the Mods window marks it "(code)". It is
  imported from a blob URL (`Mods.loadModule`, swapped out in tests), and
  `register` runs before its data is checked and applied, so the data can
  name its classes. `api.registerClass` takes names in the mod's namespace
  only; a mob entry whose id is a registered class spawns as that class
  rather than a DataMob, and saves restore it like any other. JSON mods
  cannot carry code. `?nomods` starts without any mod. The example mods in
  `examples/mods/` are held to the API by `exampleMods.test.ts`; the format
  is documented in MODDING.md.
  - _What code mods are given_ grew with two worked examples
    (`shades.js`, a monster with an AI of its own; `hollows.js`, a floor of
    its own): `Ballistica`, `Patch`, `Bestiary`, `Generator`,
    `BuffIndicator`, and `effects` (a blink's `appear`, `CellEmitter`,
    `Speck`).
  - _A mob's own AI states_ (`Mob.addState(tag, state)`): upstream saves a
    mob's state by matching it against its five, so any other came back
    asleep; one added under a tag is saved and restored by it.
  - _A mod's own text_: `strings` keys under the mod's id
    (`shades:Shade.blink`) are its own, needing no game text to replace; a
    translation may give any mod's.
- **Spawns and loot** (`content/spawns.ts`, `content/loot.ts`, new).
  Bestiary's tables (weights and mob ids by depth, the fallback, the
  one-in-30 rare variants) and Generator's rows (each category's chance,
  parent class and weighted items) are data; `boss: true` on the seven boss
  entries replaces `isBoss`'s list. The rolls are upstream's, in its order, so
  seeded runs are unchanged. Generator's rows are resolved from content and
  rebuilt when it changes (`Content.version`); the SEED and MISC rows, which
  the port used to fill from `PlantKinds` / `MiscKinds` to dodge an import
  cycle, are listed in data like the rest, and those two modules only load
  the classes now. Abstract parents (Weapon, Potion and the rest) register
  as types (`registerType`) so data can name them.
- **Mobs from data alone** (`content/DataMob.ts`, `DataMobSprite.ts`,
  new). A mob whose id carries a namespace (`mymod:Slime`) needs no class:
  `Content.mobClass` makes a `DataMob` subclass for it, registered under the
  id so saves name it and build it back (made as soon as its entry is laid,
  before any save loads). Its numbers are Mob's; what it does is a small
  behaviour library named in its entry: `ai: 'ranged'` with a `bolt` (one of
  MagicMissile's styles and a damage range; adjacent, it bites as usual),
  `fleeBelow` (a share of its health), and `onHit` (buffs laid by its hits,
  each with a chance and a duration). Its `look` is a texture cut into a
  frame grid plus idle, run, attack, die (and zap) animations and a blood
  colour; `DataMobSprite` builds the sprite from it. Behaviour beyond the
  library is for code mods. A ranged mob drawn with a game sprite (`sprite`,
  not a `look`) has its bolt drawn by `DataMob`: such a sprite only plays
  its casting, and the bolt, never fired, used to leave the game waiting.
- **Player-installed mods** (`content/Mods.ts`, `windows/WndMods.ts`, new).
  A mod is one JSON file: `{format: 'pixel-dungeon-web-mod', id, name,
mobs, spawns, loot, images}`. New mobs are named in the mod's namespace
  (`slimes:Slime`); a bare upstream id (`Gnoll`) changes that mob, naming only
  what changes. Images are data URLs named `id:file.png`, decoded into the
  texture cache (`TextureCache.decode`). Installing checks the whole mod --
  every class, buff, mob, item, category and image it names must exist, its
  numbers must be numbers -- and refuses it with a sentence saying why.
  Installed mods are stored with the saves (`mods.json`, so an export carries
  them), and those turned on are laid over the content at startup, in the
  order installed; one that no longer fits is skipped and logged. Turning
  mods on or off takes a restart, from the Mods window in the title's
  settings. Saves record the mods a game is played with (key `mods`), and a
  game whose mods are not on is refused with a message naming them rather
  than failing halfway; ranking records keep the list too. Mods are data
  only: nothing in one runs.
- `Content.layerMobs`, `layerSpawns` and `layerLoot` lay data over the
  defaults (what mods will use); `Content.reset` goes back to upstream.
- `content/tables.snapshot.test.ts` freezes what the tables do: for every
  depth and category, the weights each roll sees and what each outcome makes,
  the rare variants and every mob's boss flag.
- **Levels as data** (`content/levels.ts`, new). Which level each depth is,
  and whether it is a boss's floor or has a shop (upstream: the switch in
  `Dungeon.newLevel`, `bossLevel` and `shopOnLevel`); the level below the
  last (`DeadEndLevel`); the special rooms (`Room.SPECIALS`, upstream's
  order; `Room.SPECIALS_ORDER` is gone); and, per level class, its tile and
  water textures, water and grass patches, trap weights and room sizes
  (upstream: `tilesTex`, `waterTex`, `water`, `grass`, `trapChances` and
  `minRoomSize`/`maxRoomSize` in each class, now read through
  `Level.region()`). `Dungeon.newLevel` builds the class by name
  (`Content.classOf`), so 11 late bindings for level classes are gone.
  The boss sound now loads on a boss floor (`Dungeon.bossLevel()`) rather
  than on `depth % 5 == 0`, the same floors without mods. Mods lay
  `levels` over this (`Content.layerLevels`); a code mod adds a room type
  with `registerRoom` (`Room.addType`). A save keeps its specials' order;
  on loading, rooms the content no longer lists are dropped and new ones
  join at the back (without mods, nothing changes). Room layouts and boss
  arenas stay in their classes, and code that counts depths in fives
  (`RegularLevel`'s laboratory and mob count, `WndTradeItem`'s prices)
  is left as upstream wrote it.
- **Hero classes as data** (`content/heroes.ts`, new). Each class's
  title and perks (text keys), sprite, avatar, icon, save files, starting
  kit (stats, armour, weapon, ring, backpack, quickslot, known items),
  class armour, subclasses, mastery and unlock badges; each subclass's
  title and text. `HeroClasses` reads them, and the kit is laid out in one
  order for every class (stats, armour, weapon, ring, backpack): upstream's
  per-class order differs a little, and the hero snapshot shows the same
  result. What set a class apart was a check of its name at each place
  (`heroClass === 'ROGUE'` in Hunger, Hero, Ring, MissileWeapon, Weapon,
  Dewdrop, Level, Wand, Food); each is now a named trait
  (`HeroClasses.has(hero, 'slowHunger')`, `HERO_TRAITS`). The class
  armours check the class's `classArmor`, and the Armor Kit makes it; the
  Tome of Mastery offers the class's `subclasses`; the save files come from
  the data (upstream's names, `game.dat` and `depth%d.dat` for the rogue,
  kept); the start screen lays out every class (two to a row in portrait,
  one row in landscape: upstream's layout for four) and locks each by its
  `unlockedBy`. `HeroClass` and `HeroSubClass` widen to mods' names
  (`mymod:Knight`); a ranking keeps a class the content has lost, and
  shows the warrior's icon for it. Class badges stay upstream's four
  classes': a mod's class earns none of its own, and the all-classes badges
  still need upstream's four. Mods lay `heroClasses` and `subclasses` over
  this; a new subclass's behaviour is a code mod's buff (`buff`), given on
  choosing it. The class window keeps the rogue's
  subclasses in upstream's order (`masteryTab`). The four class armours'
  late bindings are gone.
- `actors/hero/heroes.snapshot.test.ts` freezes what each class starts
  with and how it reads (stats, kit, quickslot, known items, darts and
  wands in its hands, files, text), recorded before the classes moved.
- **Languages.** A mod may name its `language`, and then holds only
  strings: a translation. `Strings` keeps each mod's text apart and lays a
  translation on top only while it is the one chosen (Settings, Language,
  on the title screen: kept as `language`), so choosing one needs no
  restart, only a redraw of the title. The fonts hold ASCII, so
  `Font.fold` draws accented letters without their accents (NFKD, marks
  dropped; ß, æ, œ, ø, ł and the like spelt out; typographic punctuation
  made plain); a mod whose text has a character the fonts cannot draw even
  so is refused. Folding is a no-op for ASCII, so the game's own text is
  untouched.
- **Mods from a link** (`content/ModLink.ts`, new). `?mod=<url>` (https, or
  this site's own) is taken out of the address as the page starts and
  offered on the title screen once: fetched without cookies or referrer,
  with a timeout and a size cap, then shown by name and host for the
  player to install (`WndMods.fromLink`), or, for code, given the code
  warning. A link the game will not follow is refused with a message.
  MODDING.md, "Mods from a link", gives the reasoning.
- **Save sync** (`SaveSync.ts`, new; browsers with the File System Access
  API, so Chromium's). Settings, Sync saves to a file: the player picks a
  file, and every file -- games, rankings, badges, mods -- is written to it
  as Export saves writes them, two seconds after they change (a save writes
  several) or as the page is hidden. `files.ts` gains `onFilesChanged` for
  it. Kept in a folder a cloud drive syncs, the file carries the saves
  between devices. The file's handle is kept in IndexedDB
  (`pixel-dungeon-sync`) with its time stamp as this browser last wrote it;
  when the file is newer and holds other saves (another device wrote), sync
  stops and asks whose to keep -- the file's (imported, then the page starts
  over) or this browser's -- before every write as well as on start, so
  nothing is overwritten unasked. After a reload the browser may want its
  leave again, which it asks only on a tap: sync waits, paused, for the
  player's next one.
- **Lockstep, for replays.** A seeded run now plays the same for the same
  moves, frame for frame:
  - _Frames of one length._ The loop steps in sixtieths of a second, as
    many as the time that passed holds (four at most, after a stall),
    where upstream steps once a frame by however long it took
    (`watabou/input/Lockstep.ts`, `Game.onDrawFrame`).
  - _Input at the start of a frame._ Pointers, keys, the wheel, a pad's
    presses and a new screen size wait for the next frame, after any scene
    switch, as upstream's Android touches did; a pointer's moves within one
    frame count as its last. The scene is rebuilt six frames after a
    resize, not after a 100 ms timer.
  - _The run's own random stream._ Upstream draws play from `Math.random`;
    here a run draws from a stream seeded from its seed
    (`Seed.PART_PLAY`), kept in the save (`play`) so a loaded game carries
    on with the same dice. A save from before starts one from its seed and
    depth. Floors and the other seeded parts still push their own seeds.
  - _What is only seen draws apart._ Particles, sparks, a camera's shake,
    the surface's stars, a level's decorations (157 calls: those inside a
    `Gizmo`, or an `addVisuals`) and `ColorMath.random` draw from
    `VisualRandom` (`Math.random`), so the frame rate and what a loaded
    save shows do not move the game's dice. The attack button's choice of
    target stays the game's.
  - _Night is asked._ `Dungeon.isNight()` replaces the clock read, so a
    replay can answer as the recording did.
- **Replays.** Every new run is recorded beside its save (`<save>.replay`,
  `Replay.ts`): the class, seed, challenges, the mods it ran with,
  `badges.dat` (the starting kit hangs on it), and per page it was played
  in (a _session_) the screen size, the settings that move input (zoom,
  layout, keys), the input events by frame, night's answers and, at each
  save, a hash of the hero, depth and gold. A run that ends leaves its
  recording as the last run (`replay-last.json`), with how it ended.
  - _Watching_ (title settings, Replays; `?replay`, `ReplayHost.ts`)
    begins the run as recorded and feeds the events back at their frames,
    on a letterboxed screen of the recorded size, with the files in memory
    and the settings overlaid, so the player's own saves and settings stay
    as they were. A session's last save is where the next carried on from:
    play switches to CONTINUE there. Each save's hash is compared, and the
    bar shows where play went another way. Pause, 1× to 8×, and leaving.
  - _Saving one:_ the game menu's Save replay downloads the run so far;
    the Replays window saves the last run.
  - _Pause saves._ A page hidden mid-run saves through `Actor.fixTime`,
    which moves the game; the recording keeps a pause event and the replay
    saves at that frame too.
  - _A run ended by a mob_ loses its save before it is failed and ranked
    (upstream's order); the recording learns how it ended when it is
    ranked (`Replay.onRanked`, from `Rankings.onSubmit`).
  - _The daily challenge_ (`Daily.ts`): one seed a day by the player's
    date (`Seed.parse('daily 2026-12-30')`), for the next new run only
    (`Seed.next`; the title lets a chosen one go). Its recording names the
    day, and when it is ranked its score is kept as the day's best if it
    beats it (`daily.json`). Started and shown from the Replays window.
  - _Not carried:_ code mods (the viewer must have them installed; a
    replay names what it needs). Runs begun before replays have none.
- **Windows that fit.** A window taller or wider than the screen at the
  game's zoom (the title's settings, after the web's added rows, on a phone
  held upright) is drawn at the largest whole zoom that fits it
  (`Window.fittingZoom`); upstream's windows all fit, so they keep the
  game's zoom. The shadow is boxed in its own camera's units, which upstream
  takes to be the window's.
- `levels/levels.snapshot.test.ts` freezes every floor of three seeded runs
  (depths 1 to 27): the level class, boss and shop flags, and a hash of the
  terrain, items, mobs and plants. It was recorded before levels moved to
  data and has not changed since.
- `content/mobs.snapshot.test.ts` records every mob as play sees it (fields,
  each stat method, the random range its damage asks for, text, loot, sprite,
  resistances), on fixed seeds, and must not change. The snapshot is kept out
  of Prettier (`.prettierignore`).

## Porting hazards

Notes accumulated while translating. Read this before porting a new file.

### Integer division

The single most common source of silent bugs. Java `int / int` truncates toward
zero; JS `/` does not. Expressions like `pos / WIDTH`, `HP / 2` and `(a + b) / 2`
are everywhere in the level and combat code.

```java
int x = pos % WIDTH;   int y = pos / WIDTH;   // Java
```

```ts
const x = pos % WIDTH
const y = idiv(pos, WIDTH) // use idiv from @/java/lang
```

`toInt` (truncation toward zero) is _not_ `Math.floor` — they differ for
negatives, which matters for camera offsets and `PointF.floor`.

### Reflection in `Bundle`

Upstream saves polymorphic objects by writing `object.getClass().getName()` and
reloads them with `Class.forName(...).newInstance()`. There is no classpath to
search in JS, so each persisted class ends its module with:

```ts
registerClass('com.watabou.pixeldungeon.items.weapon.melee.Sword', Sword)
```

A module nobody imports is never evaluated, so `src/pixeldungeon/registry.ts`
imports every such module for side effects. **That barrel is the classpath — a
class missing from it silently vanishes from saves.** `Bundle` throws on an
attempt to _store_ an unregistered class, which is how the gap usually surfaces.

### `Class<T>` values

The game passes classes around constantly (`Buff.affect( hero, Burning.class )`,
`Generator.Category.classes`, `belongings.getItem( Gold.class )`). TS constructor
values fill the same role — see `Type<T>` / `NoArgType<T>` in `src/java/lang.ts` —
and `instanceof` covers `Class.isInstance`.

### Overloads

TypeScript cannot overload on parameter _type_ at runtime. Where upstream
overloads on type rather than arity, the port appends a suffix rather than
inventing new names: `Random.Int(max)` / `Random.IntBetween(min, max)`,
`Point.set(x, y)` / `Point.setPoint(p)`. `Bundle.put` is the exception — it
dispatches on the runtime value so ported call sites stay unchanged.

### Fields and methods sharing a name

Java allows `public Camera camera` alongside `public Camera camera()`.
TypeScript does not. **The field keeps the bare name; the method takes a
`get`/`set` prefix.** So far:

| Upstream                                                                   | Port                                                 |
| -------------------------------------------------------------------------- | ---------------------------------------------------- |
| `Gizmo.camera` / `camera()`                                                | `camera` / `getCamera()`                             |
| `Camera.zoom` / `zoom(v)` / `zoom(v,x,y)`                                  | `zoom` / `setZoom(v)` / `setZoomAt(v,x,y)`           |
| `Visual.alpha()` / `alpha(v)`                                              | `alpha()` / `setAlpha(v)`                            |
| `Image.texture` / `texture(tx)`                                            | `texture` / `setTexture(tx)`                         |
| `Game.step` / `step()`                                                     | `step` / `stepFrame()`                               |
| `Component.width` / `width()`                                              | `width` / `getWidth()`                               |
| `SkinnedBlock.scale` (inherited) / `scale(x,y)`                            | `scale` / `setScale(x,y)`                            |
| `CheckBox.checked` / `checked(v)`                                          | `checkedState` / `isChecked()` / `setChecked(v)`     |
| `Room.distance` / `distance()` (Graph.Node)                                | `distance` / `getDistance()`                         |
| `Room.price` / `price()` (Graph.Node)                                      | `price` / `getPrice()`                               |
| `Room.inside( int )` vs inherited `Rect.inside( Point )`                   | `insideCell( int )`                                  |
| `Room.Door.set( Type )` vs inherited `Point.set( x, y )`                   | `setType( Type )`                                    |
| `Hero.ready` / `ready()`                                                   | `ready` / `becomeReady()`                            |
| `Hero.attackSkill` (field) vs inherited `Char.attackSkill()`               | `attackSkillBase` (field renamed)                    |
| `Hero.defenseSkill` (field) vs inherited `Char.defenseSkill()`             | `defenseSkillBase` (field renamed)                   |
| `Mob.defenseSkill` (field) vs inherited `Char.defenseSkill()`              | `defenseSkillBase` (field renamed)                   |
| `Mob.sprite()` vs inherited `Char.sprite` (field)                          | `createSprite()`                                     |
| `Item.level` / `level()` / `level(v)`                                      | `level` / `getLevel()` / `setLevel(v)`               |
| `Item.quantity` / `quantity()` / `quantity(v)`                             | `quantity` / `getQuantity()` / `setQuantity(v)`      |
| `Item.name` / `name()`, `image` / `image()`, `durability` / `durability()` | field / `getName()`, `getImage()`, `getDurability()` |
| `Item.upgrade()` vs `final upgrade( int n )`                               | `upgrade()` / `upgradeBy(n)` (same for degrade)      |
| `Weapon.upgrade( boolean enchant )` vs `Item.upgrade()`                    | `upgradeEnchanting(enchant)`                         |
| `GameScene.add( Mob )` / `add( Heap )` / `add( Blob )`                     | `addMob` / `addHeap` / `addBlob`                     |
| `CharSprite.idle` / `idle()`, and `run`, `attack`, `operate`, `zap`, `die` | `idleAnim` / `idle()` etc. (fields renamed)          |
| `HeroSprite.read` / `read()`                                               | `readAnim` / `read()`                                |
| `CharSprite.onComplete( Tweener )` / `onComplete( Animation )`             | one `onComplete` dispatching on its argument         |
| `TouchArea( Visual )` / `TouchArea( x, y, w, h )`                          | one constructor taking either                        |

A different flavour: **a subclass cannot redeclare a private static of the
same name.** `Weapon` and `Armor` both define `TXT_TO_STRING`/`TXT_BROKEN`,
which `Item` already has. TypeScript collapses the two declarations and
rejects the class; those constants live at module scope in their file
instead, which keeps upstream's text and its visibility.

A related case: `Gizmo.remove()` detaches self, while `Group.remove( Gizmo )`
removes a child. An override cannot change arity, so the base method became
`Gizmo.removeSelf()`.

Two exceptions, where the collision crosses an inheritance boundary and renaming
the _method_ would ripple through unrelated classes — there the **field** is
renamed instead:

- `PixelParticle.size` (field) vs the `size()` inherited from `PseudoPixel`
  → the field became `particleSize`.
- `CameraScrollTweener.camera` vs `Gizmo.camera`. In Java the subclass field
  merely _hides_ the parent's; TypeScript collapses them into one property.
  Harmless here (a tweener is never drawn) but the pattern needs watching.

### A sprite's texture must be in the preload list

`TextureCache.get` is synchronous — the web cannot block on a fetch the way
Android blocks on a bitmap — so every texture is fetched up front by
`TextureCache.preload( PRELOAD )` in `main.ts`, and `get` throws on a miss
rather than handing back a blank texture.

A sprite is built inside `GameScene.create`. So a texture missing from PRELOAD
does not degrade: it throws halfway through `create`, leaving the scene with a
null `fog` and `log`, and every frame after that throws too. The game wedges,
and only on the levels that happen to carry that mob.

This is invisible to everything but a browser. The typecheck cannot see it (the
list is strings, and the name resolves) and the unit tests cannot (they never
build a sprite — there is no GL context). `statue.png`, `wraith.png`,
`mimic.png` and `piranha.png` all reached main this way before the first
in-browser run caught them.

`src/preload.test.ts` now compares the two lists as text: every
`setTexture( Assets.X )` under `sprites/` must appear in `main.ts`'s PRELOAD.
**Add a mob's sheet to PRELOAD in the same commit as its sprite.**

### Adaptations the web forces

Three places where a literal port is impossible. Each is encapsulated so that
calling code stays unchanged.

- **No client-side vertex arrays.** Upstream hands `glVertexAttribPointer` a
  direct `FloatBuffer`. WebGL requires a buffer object, so `VertexBuffer` uploads
  the vertices and `Attribute.vertexPointer` takes a float _offset_ instead of a
  buffer. Contained entirely within `NoosaScript`'s draw methods.
- **Asset loading is async.** `TextureCache.get` is synchronous upstream (assets
  come from the APK) and all 61k lines assume it. `TextureCache.preload` fetches
  and decodes everything up front so `get` can stay synchronous; a `get` for an
  asset that was never preloaded throws rather than returning blank.
- **The version is written out.** Upstream's `Game.version` comes from the
  Android manifest's `versionName` at runtime. Here it is the literal
  `'1.9.1'`, the release the reference checkout holds; `Game.test.ts` checks
  it against the manifest when `reference/` is present. (Until 2026-12-28 it
  said "1.9.2a", which no source supported. Saves from before then carry that
  string, which upstream writes but never reads.)
- **Shaders stay GLSL ES 1.00.** WebGL2 accepts `attribute`/`varying`/
  `gl_FragColor` when there is no `#version` directive, so every shader source in
  the port is byte-identical to upstream.
- **Pointer events replace the MotionEvent queue.** Upstream drains a frame's
  worth of Android `MotionEvent`s in `update()`; pointer events already arrive
  singly with a stable id, so `Touchscreen` dispatches them as they come. The
  signal's shape is unchanged, including the `null` dispatch standing for
  ACTION_MOVE.
- **Resizing relays out the scene.** Android only resizes on rotation, so
  upstream just records the new size. A browser window changes at any moment and
  `devicePixelRatio` changes with it, so `Game.resize` also refreshes the camera
  projection and rebuilds the scene (debounced) — scenes lay themselves out once,
  in `create()`.
- **Audio needs a user gesture.** Browsers start an AudioContext suspended and
  refuse `HTMLAudioElement.play()` until the page has been interacted with, so
  music started at load is dropped. `audio/context.ts` queues a refused play and
  retries it on the first gesture. Note the listener choice: `pointerdown` does
  _not_ grant user activation, and `Game` calls `preventDefault()` on it, which
  additionally suppresses the compatibility `mousedown`/`click` — so the unlock
  listens on `pointerup`/`mouseup`/`touchend`/`keydown`/`click`.
- **SoundPool and MediaPlayer have no web equivalents.** `Sample` is Web Audio
  (decoded AudioBuffers, capped at upstream's 8 concurrent streams, oldest
  dropped); `Music` is a plain `HTMLAudioElement`. Both keep their singleton
  shape so call sites still read `Sample.INSTANCE.play( ... )`.
- **Packed int pixels keep Android's byte order.** Upstream uploads `int[]`
  pixels through an IntBuffer on little-endian hardware, so GL reads
  `0xAARRGGBB` with red and blue swapped. FogOfWar's MAPPED colour
  `0x442211` therefore renders dark blue on a device. `Texture.pixelsInt`
  views the ints through a Uint32Array, reproducing that byte order exactly.
- **`Bitmap.getPixel` needs a readback.** An `ImageBitmap` is opaque, so
  `@/java/bitmap` draws it to a canvas once and caches the ImageData. Needed by
  `BitmapText.Font.splitBy` (which finds glyph edges by scanning for a marker
  colour) and by `BitmaskEmitter`.

`Texture.handMade` is dropped: it works around Android bitmap configs that
`GLUtils.texImage2D` mishandles, which has no web analogue.

### org.json defaults

`Bundle`'s getters mirror org.json's `opt*` family, _including_ its quirks: a
missing int reads as `0`, a missing string as `""`, and a missing float as `NaN`
(from `optDouble`). Preserved deliberately rather than "fixed".

### Known upstream bugs

Faithfulness has limits — where upstream would throw, the port cannot silently
produce `NaN` instead. Deviations are commented at the site and listed here.

- `ColorMath.interpolate(p, colors...)` computes its segment from `colors.length`
  rather than `colors.length - 1`, indexing past the end for `p` near 1. Java
  throws; the port clamps to the last colour.
- `Random.chances` reads `chances[i + 1]` unguarded. Unreachable unless every
  weight is zero, where Java throws; the port falls through to its `return 0`.
- `BitmapText.updateVertices` dereferences an unknown character's frame, which
  NPEs in Java; the port skips the glyph.
- `Group.addToBack` indexes `members.get( 0 )` on a possibly empty list, which
  throws in Java; the port falls through to the insert path it clearly intends.
- `RegularLevel.build` dereferences a null path when the entrance room is cut
  off from the exit; Java crashes. The port returns false, which retries
  generation — what the surrounding retry loop is for.
- `BitmaskEmitter` masks `0x000000FF` — the **blue** channel, not alpha, despite
  the comment about transparent images. Kept as-is: PD's transparent pixels are
  fully zero, so both tests agree on every sprite the game actually uses.

### `Array.prototype.sort` is lexicographic

`Collections.sort` on a list of Integers is numeric. JS `sort()` with no
comparator converts to strings: `[10, 9].sort()` stays `[10, 9]`. Always pass
`(a, b) => a - b`. First hit in `PassagePainter`.

### Static initialisers inside the import cycle

A Java `static` field initialised from another class (`new int[Level.LENGTH]`)
becomes a module-evaluation-time read in TS. Inside the Actor/Char/Level cycle
that read can land before the other module has finished evaluating and throw a
TDZ error. Read such values lazily, at call time. Done so far in `Actor.chars`,
`ShadowCaster`, `Ballistica`, `Patch` and `Dungeon.visible`.

A lazily sized array needs sizing on **every** path that reads it, not only the
one the demo happened to take. `Dungeon.visible` was sized by hand in `main.ts`;
once the game booted through `Dungeon.init` and a restored save, nothing sized
it, and the hero saw nothing — a black floor under a working HUD, with every
test green because the tests sized it themselves.

### A base class must not import its subclass

The worst cycle bug so far. `Actor.ts` imported `Char` at runtime for
`instanceof Char`, while `Char` and `Buff` both `extends Actor`. When `Actor`
loads first its imports run first, so `Buff`'s `extends Actor` executes
before `Actor` exists and the app fails to boot with a TDZ error. The
typecheck and every test passed, because they happened to load `Char` first.

Rules: a base class takes its subclasses as `import type` only, and replaces
`instanceof Subclass` with a method the subclass overrides (`Actor.asChar()`).
Also watch value imports used only as types — under `verbatimModuleSyntax`
they are kept as real runtime edges.

**`src/imports.test.ts` guards this:** it loads every module as the first
import of a fresh module graph, so no load order can hide such a cycle.
Verified to fail on eight entry points with the original bug reintroduced.

It also bites **transitively**: `Actor` -> `Dungeon` -> `Char` crashed the
same way once `Dungeon` imported `Char` for an `instanceof`. Inside the cycle,
use `actor.asChar()` rather than `instanceof Char`.

**Sprite base classes take the game logic through `late`.** The game logic
calls GameScene statically (190 call sites upstream) and GameScene constructs
sprites, so a sprite base class that imported `Level` would reach one of its
own subclasses. `CharSprite` (and later `MobSprite`, `ItemSprite`, ...)
imports nothing from the game logic and reaches `Level`/`DungeonTilemap`
through `@/pixeldungeon/late` at call time; each class binds itself when its
module loads. Everything else imports normally.

The same detour serves anything else the cluster sits upstream of. `Level`
reaches `Bestiary` that way (it imports every `Mob`), and, since the blobs
slice, the traps: three of them seed a `Blob`, which is an `Actor`, and
`Actor` -> `Dungeon` -> `Level` closes the loop. `levels/traps/Traps.ts`
gathers them and binds itself; `Blob` also keeps `WIDTH`/`HEIGHT`/`LENGTH` as
getters so loading it never depends on `Level` having finished.

### Subclass through a class expression inside a cycle

Upstream returns anonymous `Actor` subclasses from methods (`Level.respawner`
is the first; more follow). Ported as a **class declaration** inside the
method, the superclass resolves to `undefined` whenever the module graph is
entered at `Actor` — even though `typeof Actor` is `'function'` on the line
above it. A class **expression** in the same place works:

```ts
// throws "Class extends value undefined" when loaded Actor-first
class Respawner extends Actor { ... }

// fine: the binding is read when the expression evaluates
const Respawner = class extends Actor { ... }
```

`src/pixeldungeon/levels/mobs.test.ts` pins this down: it imports `Actor`
first on purpose and then calls `respawner()`. `imports.test.ts` cannot catch
it, because the module _loads_ fine — it is only calling the method that
fails.

### Fields assigned in createChildren

`Component`'s constructor calls `createChildren()`, so it runs **before** the
subclass's field initializers. That bites twice:

- **A write gets undone.** `protected hotArea: TouchArea = null` in `Button`
  was reset to `null` right after `createChildren()` built the hot area — no
  `Button` had ever been constructed in the running game, so nothing had
  crashed yet. Declare such fields without an initializer
  (`protected hotArea!: TouchArea`); with `useDefineForClassFields: false` that
  emits no assignment at all.
- **A read sees `undefined`.** Java zero-fills every field before any
  constructor runs, so upstream `StatusPane` reads `lastTier` (declared
  `= 0`) inside `createChildren()` and gets `0`. Here it is `undefined`. Use
  the Java default directly at that call site.

`src/watabou/noosa/ui/Component.test.ts` pins both. The same order applies to
anything else a base constructor calls virtually.

### The stub that must still roll the dice

Where a slice skips an effect that upstream rolls for — `MeleeWeapon.random`'s
enchantment, `Armor.random`'s glyph — keep the `Random` call and skip only the
effect. Dropping the roll shifts every later number in the sequence, so levels
generated from the same seed would diverge from upstream for reasons that have
nothing to do with the missing feature.

### Tests that build on a random floor

Most behaviour tests generate a real level and then pick cells on it, so a
helper that is not strict enough fails only now and then -- once in a dozen
full runs. Four did, all fixed 2026-12-23: a second open 3x3 patch that some
floors lack, a cell chosen with a heap already on it (a chest turns a drop
aside, as upstream), a floor monster standing where a test expected a sheep,
and a hero whose entrance had no clear line of throw. The rules: clear or
check heaps and creatures as well as terrain, reroll the floor rather than
assume a shape, and find flakes by looping the suite with
`--reporter=json` and reading the failures by name.

A fifth hung the suite instead of failing it (fixed 2026-12-31): a
\`do { cell = level.randomRespawnCell() } while (cell is not bare floor)\`
loop. A regular level's \`randomRespawnCell\` picks only from its standard
rooms; on some sewer floors those hold no bare cell free of earlier drops,
so the loop never ended (`Ghost.test`, about 1 run in 13). A test that
needs a cell of some kind lists the floor's cells of that kind and draws
one, and fails if there are none: never wait on a random pick.

### Gotchas that are not bugs

- **`Emitter.autoKill`.** An emitter with no living particles kills itself on its
  very first `update()`. The game always creates emitters on demand and bursts
  immediately, so it never notices; a long-lived emitter created up front must
  set `autoKill = false` or it is dead before its first burst.
- **Hidden tabs get no frames.** Browsers stop `requestAnimationFrame` for a
  background tab, so the game loop freezes there; an automated test tab is
  often hidden. Symptoms: a tap moves the hero one step (that step runs
  synchronously in the input handler) and the walk never continues. To test
  logic in such a tab, drive the loop directly through the dev handle
  `window.PD.stepFrame( frames, ms )` that `main.ts` installs. Pass a frame
  length: `stepFrame()` on its own leaves `Game.elapsed` at 0, so animations
  never finish and anything waiting on one (an attack waits for its animation
  to call `onAttackComplete`) waits forever. Each resume also starts with a
  zero-length frame, on purpose (`onResume` resets the clock) — so tweens never
  advance during a screenshot of a hidden tab.
- **A hidden tab never draws, and automated clicks drift.** `stepFrame()`
  updates but does not draw, and a background tab gets no animation frames, so
  `window.PD.stepFrame` draws its last frame itself — otherwise a screenshot
  shows whatever the canvas held before. The browser tool's screenshots also
  change size between captures (1349, 1337 and 1388 px wide for one 1336 px
  viewport) and its clicks are placed relative to them, so a click aimed from a
  screenshot drifts (measured: requested x=1171, delivered x=1160). Reliable
  instead: compute the element's CSS position from its camera,
  `rect.left + (camera.x + (element.x - camera.scroll.x) * camera.zoom) * canvas.clientWidth / canvas.width`,
  and dispatch `pointerdown`/`pointerup` on the canvas there, shadowing
  `canvas.setPointerCapture` with a no-op meanwhile — a synthetic pointer has
  no live pointer to capture, and the game's listener would throw before
  reaching Touchscreen. And do not drive a tab someone is also clicking in:
  their clicks open and close windows under the script.
- **Never `import('/src/...')` from the console.** The dev server serves the
  page's own modules under HMR-stamped URLs (`?t=...`), so an un-stamped import
  fetches and evaluates a _second copy of the whole module graph_: a different
  `Dungeon`, a different actor list, a `GameScene` with no scene in it, and tens
  of seconds of transforms that look exactly like a hung game. Use the `PD`
  handle instead. (A page mid-HMR-reload, or one whose source has a transient
  syntax error, hangs console imports the same way.)
- **`PD.newLevel` from the console needs `Game.switchScene(GameScene)` after
  it**, as the R key does. Without it the old scene stays up over the new
  floor, its monsters have no sprites, and the first one to attack waits
  forever for an animation. The demo jump also calls `Actor.fixTime` now, as
  the stairs do; before, every jump left the hero's clock further ahead of the
  restarted world, and the monsters took that many free turns first.
- **The turn loop only advances when the hero acts.** `Actor.process` stops at
  the hero the moment it has no action queued, so mobs appear frozen — including
  when a test taps the hero's own cell, which is a no-op until `Hero.search` is
  ported.

---

## Working on the port

```sh
pnpm install
pnpm reference     # clone the upstream Java sources into reference/ (gitignored)
pnpm dev           # Vite dev server
pnpm typecheck
pnpm format
pnpm test
```

CI (`.github/workflows/deploy.yml`) runs `format:check`, the tests, `mod
check` on the examples and the build; without `reference/`, the one test
that reads upstream's manifest is skipped. A `v*` tag publishes `dist` to
GitHub Pages (README, "Publishing it"). The build renames the service
worker's cache after its own files (`vite.config.ts`, `sw-version`): the
new `sw.js` differs, so browsers install it, and it drops the last build's
files, which a fixed cache name kept forever.

The upstream Java lives in `reference/` and is **not** committed — it is the
thing being ported from, kept alongside for line-by-line comparison.
