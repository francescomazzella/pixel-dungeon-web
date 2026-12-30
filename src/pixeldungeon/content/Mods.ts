/*
 * Pixel Dungeon Web
 * Copyright (C) 2026 Pixel Dungeon Web contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>
 */

import MOD_SCHEMA from './mod.schema.json'
import { type Schema, schemaProblem } from './schemaCheck'
import { readFile, writeFile } from '@/java/files'
import { Font } from '@/watabou/noosa/BitmapText'
import { TextureCache } from '@/watabou/gltextures/TextureCache'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { late } from '@/pixeldungeon/late'
import { Content } from './Content'
import { Strings } from './Strings'
import { BOLTS, HERO_TRAITS, TRAPS } from './types'
import type {
  AnimDef,
  HeroClassDef,
  KitItemDef,
  SubClassDef,
  ItemDef,
  LevelsLayer,
  LootCategoryDef,
  PatchDef,
  LootDef,
  MobDef,
  SpawnsDef,
  SpriteDef,
  Weighted,
} from './types'

/**
 * A mod: data laid over the game's content. What a player installs is one
 * JSON file of this shape.
 */
export interface ModDef {
  readonly format: typeof FORMAT
  /** Lower case, digits and dashes: the namespace of what it adds. */
  readonly id: string
  readonly name: string
  readonly version?: string
  readonly description?: string
  /**
   * Mobs by id. A new one is named in the mod's namespace (`mymod:Slime`);
   * an upstream id (`Gnoll`) changes that mob, naming only what changes.
   */
  readonly mobs?: Readonly<Record<string, MobDef>>
  readonly spawns?: Partial<SpawnsDef>
  /**
   * Items by id (`items.weapon.melee.Sword`), naming only what changes. A mod
   * cannot add an item: what an item does is code.
   */
  readonly items?: Readonly<Record<string, ItemDef>>
  /** Loot categories (`WEAPON`, `POTION`, ...), naming only what changes. */
  readonly loot?: Readonly<Record<string, Partial<LootCategoryDef>>>
  /**
   * The game's text, by key (content/text.ts), in other words: a
   * translation, or a joke. Placeholders must stay, in order.
   */
  readonly strings?: Readonly<Record<string, string>>
  /**
   * A translation's language, in its own words (`Italiano`): its strings
   * then show only while the player has chosen it (Settings, Language).
   * A translation holds nothing but strings.
   */
  readonly language?: string
  /**
   * Upstream sprites by id (`sprites.RatSprite`): a texture (a mod's image
   * will do), the grid, and animations by field, naming only what changes.
   */
  readonly sprites?: Readonly<Record<string, Partial<SpriteDef>>>
  /**
   * The floors: which level class each depth is and whether a boss or a
   * shop is there, the special rooms levels roll (a code mod's among them),
   * and each region's textures, water, grass, traps and room sizes.
   */
  readonly levels?: LevelsLayer
  /**
   * Hero classes by id, naming only what changes (`WARRIOR`), or a new one
   * in the mod's namespace (`mymod:Knight`): its title, sprite, kit,
   * traits and two subclasses.
   */
  readonly heroClasses?: Readonly<Record<string, Partial<HeroClassDef>>>
  /** Subclasses by id, as heroClasses; a new one's behaviour is a code mod's buff. */
  readonly subclasses?: Readonly<Record<string, Partial<SubClassDef>>>
  /**
   * A code mod's source: an ES module exporting `mod` (this, less the
   * format) and, optionally, `register(api)`. Set by installCode, after the
   * player agreed to run it.
   */
  readonly script?: string
  /** Images, by name (`mymod:slime.png`), as `data:image/png;base64,` URLs. */
  readonly images?: Readonly<Record<string, string>>
}

export interface InstalledMod {
  readonly mod: ModDef
  readonly enabled: boolean
}

export const FORMAT = 'pixel-dungeon-web-mod'
const FILE = 'mods.json'
const ID = /^[a-z0-9][a-z0-9-]{0,31}$/
const STATES = ['SLEEPING', 'HUNTING', 'WANDERING', 'FLEEING', 'PASSIVE']

/**
 * A mod file as written: what mod.schema.json describes. Code mods carry
 * their source only once installed, so a file never does.
 */
export type ModFile = Omit<ModDef, 'script'> & {
  /** The schema, for editors: `./mod.schema.json` or its URL. */
  readonly $schema?: string
}

/** What a code mod's module exports. */
export interface CodeModule {
  readonly mod?: Omit<ModDef, 'format' | 'script'>
  readonly register?: (api: import('./ModApi').ModApi) => void | Promise<void>
}

/** A mod that cannot be installed or applied, and why, in words for players. */
export class ModError extends Error {}

/** A save made with mods that are not on. */
export class MissingModsError extends Error {
  constructor(public readonly missing: readonly string[]) {
    super(
      `This game was played with ${missing.length === 1 ? 'a mod' : 'mods'} not turned on: ${missing.join(', ')}.`,
    )
  }
}

/**
 * Player-installed mods: checked whole on the way in, kept with the saves
 * (so an export carries them), and laid over the content at startup, in the
 * order installed. Turning one on or off takes a restart: what is built from
 * content is built once.
 *
 * Data only. A mob a mod adds is a DataMob, its behaviour composed from the
 * library its entry names; nothing in a mod runs.
 *
 * Web addition (PORTING.md, "Divergences"); no upstream counterpart.
 */
export class Mods {
  private constructor() {}

  private static activeIds: string[] = []
  private static devIds: string[] = []

  /** The ids of the mods applied this session, in order: saves record them. */
  public static active(): readonly string[] {
    return Mods.activeIds
  }

  /** Every mod in play, dev mods too: what a save that needs one may find. */
  public static present(): readonly string[] {
    return [...Mods.activeIds, ...Mods.devIds]
  }

  public static installed(): InstalledMod[] {
    let text: string
    try {
      text = readFile(FILE)
    } catch {
      return []
    }
    try {
      const list = JSON.parse(text) as InstalledMod[]
      return Array.isArray(list) ? list : []
    } catch {
      return []
    }
  }

  private static store(list: readonly InstalledMod[]): void {
    writeFile(FILE, JSON.stringify(list))
  }

  /** Reads and checks a mod file; installs it on, replacing one with its id. */
  public static install(json: string): ModDef {
    const mod = Mods.parse(json)
    if (mod.script !== undefined) {
      throw new ModError('A mod with code is installed from its .js file.')
    }
    Mods.check(mod)
    const list = Mods.installed().filter((m) => m.mod.id !== mod.id)
    list.push({ mod, enabled: true })
    Mods.store(list)
    return mod
  }

  public static setEnabled(id: string, enabled: boolean): void {
    Mods.store(Mods.installed().map((m) => (m.mod.id === id ? { mod: m.mod, enabled } : m)))
  }

  public static remove(id: string): void {
    Mods.store(Mods.installed().filter((m) => m.mod.id !== id))
  }

  /**
   * Lays every mod that is on over the content, at startup. One that no
   * longer fits (a mod before it changed) is skipped and reported, not fatal.
   */
  /**
   * `only`: these installed mods, in this order, on or off -- what a replay
   * was played with (PORTING.md, "Replays").
   */
  public static async applyInstalled(
    only?: readonly string[],
  ): Promise<{ applied: string[]; failed: string[] }> {
    const applied: string[] = []
    const failed: string[] = []
    const installed = Mods.installed()
    const chosen =
      only === undefined
        ? installed.filter((m) => m.enabled)
        : only.flatMap((id) => installed.filter((m) => m.mod.id === id))
    for (const { mod } of chosen) {
      try {
        await Mods.apply(mod)
        applied.push(mod.id)
      } catch (e) {
        console.warn(`Mod "${mod.id}" not applied:`, e)
        failed.push(mod.id)
      }
    }
    return { applied, failed }
  }

  /** Whether the game has an image by this name. `pnpm mod` looks on disk. */
  public static gameImage: (name: string) => boolean = (name) => TextureCache.hasBitmap(name)

  /** Whether a mod runs code (and so needed the player's say-so). */
  public static runsCode(mod: ModDef): boolean {
    return mod.script !== undefined
  }

  /**
   * How a code mod's source becomes a module. In the page, a blob URL;
   * tests hand over a module object instead.
   */
  public static loadModule: (source: string) => Promise<CodeModule> = async (source) => {
    const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
    try {
      return (await import(/* @vite-ignore */ url)) as CodeModule
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  /** Runs a code mod's register(api): its classes exist before its data is checked. */
  private static async run(mod: ModDef, reload = false): Promise<void> {
    if (mod.script === undefined) {
      return
    }
    const module = await Mods.loadModule(mod.script)
    if (module.register !== undefined) {
      const { makeApi } = await import('./ModApi')
      await module.register(makeApi(mod.id, reload))
    }
  }

  /**
   * Installs a code mod (a .js file). Importing it runs it, so call this
   * only once the player has agreed to run it.
   */
  public static async installCode(source: string): Promise<ModDef> {
    const withCode = await Mods.fromCode(source)
    await Mods.run(withCode)
    Mods.check(withCode)
    const list = Mods.installed().filter((m) => m.mod.id !== withCode.id)
    list.push({ mod: withCode, enabled: true })
    Mods.store(list)
    return withCode
  }

  /** A code mod's ModDef, from its source. Importing it runs it. */
  public static async fromCode(source: string): Promise<ModDef> {
    let module: CodeModule
    try {
      module = await Mods.loadModule(source)
    } catch (e) {
      throw new ModError(`This mod's code does not load: ${e instanceof Error ? e.message : String(e)}`)
    }
    if (typeof module.mod !== 'object' || module.mod === null) {
      throw new ModError('A code mod must export `mod`: its id, its name and any data.')
    }
    const mod = Mods.parseDoc({ ...module.mod, format: FORMAT })
    return { ...mod, script: source }
  }

  /** Runs a mod's code, if any, decodes its images and lays its data over the content. */
  /**
   * `dev`: a mod under development (DevMods), which is not recorded in
   * saves and whose classes take over their names on a reload.
   */
  public static async apply(mod: ModDef, dev = false): Promise<void> {
    await Mods.run(mod, dev)
    Mods.check(mod)
    for (const [name, url] of Object.entries(mod.images ?? {})) {
      await TextureCache.decode(name, await (await fetch(url)).blob())
    }
    if (mod.mobs !== undefined) {
      Content.layerMobs(mod.mobs)
    }
    if (mod.spawns !== undefined) {
      Content.layerSpawns(mod.spawns)
    }
    if (mod.items !== undefined) {
      Content.layerItems(mod.items)
    }
    if (mod.strings !== undefined || mod.language !== undefined) {
      Strings.addSource(mod.id, mod.strings ?? {}, mod.language)
    }
    if (mod.sprites !== undefined) {
      Content.layerSprites(mod.sprites)
    }
    if (mod.loot !== undefined) {
      Content.layerLoot(mod.loot)
    }
    if (mod.levels !== undefined) {
      Content.layerLevels(mod.levels)
    }
    if (mod.heroClasses !== undefined || mod.subclasses !== undefined) {
      Content.layerHeroes(Mods.withDefaults(mod.heroClasses ?? {}), mod.subclasses ?? {})
    }
    // A dev mod is not installed, so a save cannot ask for it back.
    if (dev) {
      Mods.devIds = [...Mods.devIds.filter((id) => id !== mod.id), mod.id]
    } else {
      Mods.activeIds = [...Mods.activeIds.filter((id) => id !== mod.id), mod.id]
    }
  }

  /** Back to no mods applied (tests; the game restarts instead). */
  public static resetForTests(): void {
    Mods.activeIds = []
    Mods.devIds = []
  }

  /** The mod in `json`, or a ModError saying what is wrong with its shape. */
  public static parse(json: string): ModDef {
    let doc: unknown
    try {
      doc = JSON.parse(json)
    } catch {
      throw new ModError('This is not a Pixel Dungeon mod.')
    }
    return Mods.parseDoc(doc)
  }

  private static parseDoc(doc: unknown): ModDef {
    const d = doc as Partial<ModDef>
    if (typeof doc !== 'object' || doc === null || d.format !== FORMAT) {
      throw new ModError('This is not a Pixel Dungeon mod.')
    }
    if (typeof d.id !== 'string' || !ID.test(d.id)) {
      throw new ModError('The mod needs an id: lower case letters, digits and dashes.')
    }
    if (typeof d.name !== 'string' || d.name.trim() === '') {
      throw new ModError(`Mod "${d.id}" needs a name.`)
    }
    return doc as ModDef
  }

  /**
   * Checks that everything `mod` names exists -- in the game, in a mod
   * already applied, or in `mod` itself -- and that its numbers are numbers.
   * Throws a ModError naming the first problem.
   */
  public static check(mod: ModDef): void {
    const fail = (what: string): never => {
      throw new ModError(`Mod "${mod.id}": ${what}`)
    }
    // The shape first: what mod.schema.json says, so a misspelt key is
    // refused rather than ignored.
    const { script: _, ...file } = mod
    const shape = schemaProblem(file, MOD_SCHEMA as unknown as Schema)
    if (shape !== null) {
      fail(shape)
    }
    const own = new Set(Object.keys(mod.mobs ?? {}))
    const mobExists = (id: string): boolean => own.has(id) || Content.hasMob(id)
    const image = (name: string): boolean => (mod.images ?? {})[name] !== undefined || Mods.gameImage(name)

    for (const [name, url] of Object.entries(mod.images ?? {})) {
      if (!name.startsWith(mod.id + ':')) {
        fail(`image "${name}" must be named "${mod.id}:..."`)
      }
      if (typeof url !== 'string' || !/^data:image\/(png|webp|gif);base64,/.test(url)) {
        fail(`image "${name}" must be a PNG, WebP or GIF data URL`)
      }
    }

    for (const [id, def] of Object.entries(mod.mobs ?? {})) {
      // A class the mod's code named is new too, but brings its own look.
      const isNew = !Content.hasMob(id)
      if (isNew && Content.hasClass(id)) {
        Mods.checkMob(id, def, false, image, fail)
        continue
      }
      if (isNew && !id.startsWith(mod.id + ':')) {
        fail(`there is no mob "${id}"; a new one is named "${mod.id}:${id}"`)
      }
      Mods.checkMob(id, def, isNew, image, fail)
    }

    const spawns = mod.spawns
    if (spawns !== undefined) {
      const list = (what: string, entries: unknown): void => {
        if (!Array.isArray(entries) || entries.length === 0) {
          fail(`${what} must list mobs`)
        }
        for (const e of entries as Weighted[]) {
          if (!Array.isArray(e) || typeof e[0] !== 'number' || e[0] < 0 || typeof e[1] !== 'string') {
            fail(`${what} has an entry that is not [weight, mob]`)
          }
          if (!mobExists(e[1])) {
            fail(`${what} names a mob that does not exist: "${e[1]}"`)
          }
        }
      }
      for (const [depth, entries] of Object.entries(spawns.depths ?? {})) {
        if (!/^[1-9][0-9]*$/.test(depth)) {
          fail(`spawn depth "${depth}" is not a depth`)
        }
        list(`spawns at depth ${depth}`, entries)
      }
      if (spawns.otherwise !== undefined) {
        list('spawns.otherwise', spawns.otherwise)
      }
      if (spawns.rareOneIn !== undefined && !(Number.isInteger(spawns.rareOneIn) && spawns.rareOneIn > 0)) {
        fail('spawns.rareOneIn must be a whole number above 0')
      }
      for (const [from, to] of Object.entries(spawns.rare ?? {})) {
        if (!mobExists(from) || !mobExists(to)) {
          fail(`the rare variant "${from}" -> "${to}" names a mob that does not exist`)
        }
      }
    }

    for (const [id, def] of Object.entries(mod.sprites ?? {})) {
      const at = `sprite "${id}"`
      if (!Content.hasSprite(id)) {
        fail(`there is no sprite "${id}"`)
      }
      if (def.texture !== undefined && !image(def.texture)) {
        fail(`${at}: there is no image "${def.texture}"`)
      }
      const frame = def.frame
      if (
        frame !== undefined &&
        !(
          Array.isArray(frame) &&
          frame.length >= 1 &&
          frame.length <= 2 &&
          frame.every((n) => n !== undefined && Number.isInteger(n) && n > 0)
        )
      ) {
        fail(`${at}: frame must be [width, height]`)
      }
      for (const [field, anim] of Object.entries(def.anims ?? {})) {
        if (!Mods.isAnim(anim)) {
          fail(`${at}: ${field} needs fps and frames`)
        }
      }
    }

    for (const [key, value] of Object.entries(mod.strings ?? {})) {
      // A mod's own text is keyed under its id (`shades:Frostbite.name`), for
      // its code to look up; a translation may give any mod's.
      const modText = key.startsWith(mod.id + ':') || (mod.language !== undefined && /^[^.:]+:/.test(key))
      const original = Strings.original(key) ?? (modText ? undefined : fail(`there is no text "${key}"`))
      if (typeof value !== 'string') {
        fail(`text "${key}" must be text`)
      }
      const glyph = Font.undrawable(value)
      if (glyph !== null) {
        fail(`text "${key}" has a character the game's font cannot draw: "${glyph}"`)
      }
      const holes = (s: string): string => (s.match(/%[sd]/g) ?? []).join('')
      if (original !== undefined && holes(value) !== holes(original)) {
        fail(`text "${key}" must keep its placeholders, in order: ${holes(original) || 'none'}`)
      }
    }

    for (const [id, def] of Object.entries(mod.items ?? {})) {
      Mods.checkItem(id, def, fail)
    }

    if (mod.language !== undefined) {
      if (mod.language.trim() === '' || Font.undrawable(mod.language) !== null) {
        fail("language must name the language, in letters the game's font can draw")
      }
      const other = Object.keys(mod).filter(
        (k) =>
          !['format', 'id', 'name', 'version', 'description', 'language', 'strings', '$schema'].includes(k),
      )
      if (other.length > 0) {
        fail(`a translation holds only strings, not ${other.join(', ')}`)
      }
    }
    if (mod.levels !== undefined) {
      Mods.checkLevels(mod.levels, image, fail)
    }
    Mods.checkHeroes(mod, image, fail)

    for (const [category, def] of Object.entries(mod.loot ?? {})) {
      if (!Content.hasLootCategory(category)) {
        fail(`there is no loot category "${category}"`)
      }
      if (def.prob !== undefined && !(typeof def.prob === 'number' && def.prob >= 0)) {
        fail(`loot ${category}: prob must be a number, 0 or more`)
      }
      if (def.superClass !== undefined && def.superClass !== null && !Content.hasClass(def.superClass)) {
        fail(`loot ${category}: there is no class "${def.superClass}"`)
      }
      for (const e of def.items ?? []) {
        if (!Array.isArray(e) || typeof e[0] !== 'number' || typeof e[1] !== 'string') {
          fail(`loot ${category} has an entry that is not [weight, item]`)
        }
        if (!Content.hasClass(e[1])) {
          fail(`loot ${category}: there is no item "${e[1]}"`)
        }
      }
    }
  }

  private static checkLevels(
    levels: LevelsLayer,
    image: (name: string) => boolean,
    fail: (what: string) => never,
  ): void {
    const levelClass = (id: string, at: string): void => {
      if (!Content.hasClass(id)) {
        fail(`${at}: there is no level "${id}"`)
      }
      const ctor = Content.classOf<{ prototype: unknown }>(id)
      if (!(ctor.prototype instanceof late.Level)) {
        fail(`${at}: "${id}" is not a level`)
      }
    }
    for (const [depth, floor] of Object.entries(levels.floors ?? {})) {
      if (!/^[1-9][0-9]*$/.test(depth)) {
        fail(`floor "${depth}" is not a depth`)
      }
      levelClass(floor.level, `floor ${depth}`)
    }
    if (levels.below !== undefined) {
      levelClass(levels.below, 'levels.below')
    }
    if (levels.specials !== undefined) {
      if (levels.specials.length === 0) {
        fail('levels.specials must list rooms')
      }
      for (const type of levels.specials) {
        if (!late.Room.canBeSpecial(type)) {
          fail(
            late.Room.isType(type)
              ? `the room "${type}" is placed by the level, not rolled as a special`
              : `there is no room "${type}"`,
          )
        }
      }
      if (new Set(levels.specials).size !== levels.specials.length) {
        fail('levels.specials names a room twice')
      }
    }
    for (const [id, region] of Object.entries(levels.regions ?? {})) {
      const at = `region "${id}"`
      levelClass(id, at)
      for (const texture of [region.tiles, region.waterTiles]) {
        if (texture !== undefined && !image(texture)) {
          fail(`${at}: there is no image "${texture}"`)
        }
      }
      const patch = (name: string, p: PatchDef | undefined): void => {
        const share = (n: number | undefined): boolean => n === undefined || (n >= 0 && n <= 1)
        if (p !== undefined && !(share(p.fill) && share(p.feelingFill) && p.smooth >= 0 && p.smooth <= 10)) {
          fail(`${at}: ${name} needs fill and feelingFill from 0 to 1, and smooth from 0 to 10`)
        }
      }
      patch('water', region.water)
      patch('grass', region.grass)
      for (const [kind, weight] of Object.entries(region.traps ?? {})) {
        if (!(TRAPS as readonly string[]).includes(kind)) {
          fail(`${at}: there is no trap "${kind}"`)
        }
        if (!(weight >= 0)) {
          fail(`${at}: trap weights must be 0 or more`)
        }
      }
      // Smaller rooms than this leave no room for a door; larger, no room for a level.
      const rooms = region.rooms
      if (rooms !== undefined && !(rooms[0] >= 5 && rooms[0] <= rooms[1] && rooms[1] <= 16)) {
        fail(`${at}: rooms must be [min, max], from 5 to 16`)
      }
    }
  }

  /** What a new class leaves out: a cloth armour, food and a key ring, and its own save files. */
  private static withDefaults(
    classes: Readonly<Record<string, Partial<HeroClassDef>>>,
  ): Record<string, Partial<HeroClassDef>> {
    const out: Record<string, Partial<HeroClassDef>> = {}
    for (const [id, def] of Object.entries(classes)) {
      const file = id.toLowerCase().replace(/[^a-z0-9-]/g, '-')
      out[id] = Content.hasHeroClass(id)
        ? def
        : {
            perks: [],
            avatar: 0,
            icon: 'WARRIOR',
            saveFile: `${file}.dat`,
            depthFile: `${file}%d.dat`,
            armor: 'items.armor.ClothArmor',
            items: [{ item: 'items.food.Food' }, { item: 'items.bags.Keyring' }],
            known: [],
            traits: [],
            ...def,
          }
    }
    return out
  }

  private static checkHeroes(
    mod: ModDef,
    image: (name: string) => boolean,
    fail: (what: string) => never,
  ): void {
    const ownSubs = new Set(Object.keys(mod.subclasses ?? {}))
    for (const [id, def] of Object.entries(mod.subclasses ?? {})) {
      const at = `subclass "${id}"`
      const isNew = !Content.hasSubClass(id)
      if (isNew && !id.startsWith(mod.id + ':')) {
        fail(`there is no subclass "${id}"; a new one is named "${mod.id}:${id}"`)
      }
      if (isNew && (def.title === undefined || def.desc === undefined)) {
        fail(`${at} needs a title and a desc`)
      }
      if (def.buff !== undefined) {
        if (!Content.hasClass(def.buff)) {
          fail(`${at}: there is no buff "${def.buff}"`)
        }
        if (!(Content.classOf<{ prototype: unknown }>(def.buff).prototype instanceof late.Buff)) {
          fail(`${at}: "${def.buff}" is not a buff`)
        }
      }
    }

    const itemClass = (id: string | undefined, at: string): void => {
      if (id !== undefined && !Content.hasItemClass(id)) {
        fail(`${at}: there is no item "${id}"`)
      }
    }
    const kit = (k: KitItemDef, at: string): void => {
      itemClass(k.item, at)
      for (const [name, n] of [
        ['quantity', k.quantity],
        ['upgrade', k.upgrade],
      ] as const) {
        if (n !== undefined && !(Number.isInteger(n) && n >= 0 && n <= 99)) {
          fail(`${at}: ${name} must be a whole number from 0 to 99`)
        }
      }
    }
    const badge = (b: string | undefined, at: string): void => {
      if (b !== undefined && !(late.Badges.names() as readonly string[]).includes(b)) {
        fail(`${at}: there is no badge "${b}"`)
      }
    }

    for (const [id, def] of Object.entries(mod.heroClasses ?? {})) {
      const at = `class "${id}"`
      const isNew = !Content.hasHeroClass(id)
      if (isNew) {
        if (!id.startsWith(mod.id + ':')) {
          fail(`there is no hero class "${id}"; a new one is named "${mod.id}:${id}"`)
        }
        for (const field of ['title', 'sprite', 'weapon', 'classArmor', 'subclasses'] as const) {
          if (def[field] === undefined) {
            fail(`${at} needs a ${field}`)
          }
        }
      }
      if (def.sprite !== undefined && !image(def.sprite)) {
        fail(`${at}: there is no image "${def.sprite}"`)
      }
      if (def.avatar !== undefined && !(Number.isInteger(def.avatar) && def.avatar >= 0 && def.avatar <= 3)) {
        fail(`${at}: avatar is one of upstream's four, 0 to 3`)
      }
      if (def.icon !== undefined && !['WARRIOR', 'MAGE', 'ROGUE', 'HUNTRESS'].includes(def.icon)) {
        fail(`${at}: icon is one of WARRIOR, MAGE, ROGUE or HUNTRESS`)
      }
      for (const file of [def.saveFile, def.depthFile]) {
        if (file !== undefined && !/^[a-z0-9-]+(%d)?\.dat$/.test(file)) {
          fail(`${at}: save files are lower case names ending in .dat`)
        }
      }
      if (def.depthFile !== undefined && !def.depthFile.includes('%d')) {
        fail(`${at}: depthFile needs %d, for the depth`)
      }
      if (def.str !== undefined && !(Number.isInteger(def.str) && def.str >= -5 && def.str <= 10)) {
        fail(`${at}: str must be a whole number from -5 to 10`)
      }
      if (def.hp !== undefined && !(Number.isInteger(def.hp) && def.hp >= -15 && def.hp <= 100)) {
        fail(`${at}: hp must be a whole number from -15 to 100`)
      }
      itemClass(def.armor, `${at}: armor`)
      itemClass(def.weapon, `${at}: weapon`)
      itemClass(def.classArmor, `${at}: classArmor`)
      if (
        def.classArmor !== undefined &&
        !(Content.classOf<{ prototype: unknown }>(def.classArmor).prototype instanceof late.ClassArmor)
      ) {
        fail(`${at}: "${def.classArmor}" is not a class armour`)
      }
      if (def.ring !== undefined) {
        kit(def.ring, `${at}: ring`)
      }
      for (const k of def.items ?? []) {
        kit(k, `${at}: items`)
      }
      if (def.quickslot !== undefined) {
        itemClass(def.quickslot, `${at}: quickslot`)
        const items = def.items ?? (isNew ? [] : Content.heroClass(id).items)
        if (!items.some((k) => k.item === def.quickslot)) {
          fail(`${at}: the quickslot must hold one of its items`)
        }
      }
      for (const k of def.known ?? []) {
        itemClass(k, `${at}: known`)
      }
      for (const trait of def.traits ?? []) {
        if (!(HERO_TRAITS as readonly string[]).includes(trait)) {
          fail(`${at}: there is no trait "${trait}"`)
        }
      }
      const subExists = (sub: string): boolean => ownSubs.has(sub) || Content.hasSubClass(sub)
      if (def.subclasses !== undefined) {
        if (def.subclasses.length !== 2 || def.subclasses[0] === def.subclasses[1]) {
          fail(`${at}: subclasses names two, not the same one twice`)
        }
        for (const sub of def.subclasses) {
          if (!subExists(sub)) {
            fail(`${at}: there is no subclass "${sub}"`)
          }
        }
      }
      for (const sub of def.masteryTab ?? []) {
        if (!subExists(sub)) {
          fail(`${at}: there is no subclass "${sub}"`)
        }
      }
      badge(def.mastery, `${at}: mastery`)
      badge(def.unlockedBy, `${at}: unlockedBy`)
    }
  }

  private static isAnim(a: AnimDef | undefined): boolean {
    return (
      a !== undefined &&
      typeof a.fps === 'number' &&
      a.fps > 0 &&
      Array.isArray(a.frames) &&
      a.frames.length > 0 &&
      a.frames.every((n) => Number.isInteger(n) && n >= 0)
    )
  }

  private static checkItem(id: string, def: ItemDef, fail: (what: string) => never): void {
    const at = `item "${id}"`
    if (!Content.hasItemClass(id)) {
      fail(`there is no item "${id}"; items are named by class, as "items.weapon.melee.Sword"`)
    }
    if (typeof def !== 'object' || def === null) {
      fail(`${at} is not an entry`)
    }
    for (const key of ['name', 'desc'] as const) {
      if (def[key] !== undefined && typeof def[key] !== 'string') {
        fail(`${at}: ${key} must be text`)
      }
    }
    for (const key of ['price', 'tier', 'accuracy', 'delay', 'strength'] as const) {
      const v = def[key]
      if (v !== undefined && !(typeof v === 'number' && Number.isFinite(v) && v >= 0)) {
        fail(`${at}: ${key} must be a number, 0 or more`)
      }
    }
    if (def.tier !== undefined && !(Number.isInteger(def.tier) && def.tier >= 1)) {
      fail(`${at}: tier must be a whole number, 1 or more`)
    }
    if (def.image !== undefined && typeof def.image !== 'number') {
      try {
        ItemSpriteSheet.named(def.image)
      } catch {
        fail(`${at}: there is no item picture "${def.image}"`)
      }
    }
    const d = def.damage
    if (
      d !== undefined &&
      !(
        Array.isArray(d) &&
        d.length === 2 &&
        typeof d[0] === 'number' &&
        typeof d[1] === 'number' &&
        d[0] <= d[1]
      )
    ) {
      fail(`${at}: damage must be [least, most]`)
    }
  }

  private static checkMob(
    id: string,
    def: MobDef,
    isNew: boolean,
    image: (name: string) => boolean,
    fail: (what: string) => never,
  ): void {
    const at = `mob "${id}"`
    if (typeof def !== 'object' || def === null) {
      fail(`${at} is not an entry`)
    }
    if (isNew) {
      if (typeof def.name !== 'string') {
        fail(`${at} needs a name`)
      }
      if (def.look === undefined && def.sprite === undefined) {
        fail(`${at} needs a look (or an upstream sprite)`)
      }
      if (typeof def.hp !== 'number') {
        fail(`${at} needs hp`)
      }
    }
    for (const key of [
      'hp',
      'defense',
      'attack',
      'armor',
      'exp',
      'maxLvl',
      'speed',
      'attackDelay',
      'fleeBelow',
    ] as const) {
      const v = def[key]
      if (v !== undefined && !(typeof v === 'number' && Number.isFinite(v) && v >= 0)) {
        fail(`${at}: ${key} must be a number, 0 or more`)
      }
    }
    const range = (what: string, r: unknown): void => {
      if (
        !Array.isArray(r) ||
        r.length !== 2 ||
        typeof r[0] !== 'number' ||
        typeof r[1] !== 'number' ||
        r[0] > r[1]
      ) {
        fail(`${at}: ${what} must be [least, most]`)
      }
    }
    if (def.damage !== undefined) {
      range('damage', def.damage)
    }
    if (def.sprite !== undefined && !Content.hasClass(def.sprite)) {
      fail(`${at}: there is no sprite "${def.sprite}"`)
    }
    if (def.state !== undefined && !STATES.includes(def.state)) {
      fail(`${at}: state must be one of ${STATES.join(', ')}`)
    }
    if (def.ai !== undefined && def.ai !== 'melee' && def.ai !== 'ranged') {
      fail(`${at}: ai must be "melee" or "ranged"`)
    }
    if (def.ai === 'ranged' && def.bolt === undefined) {
      fail(`${at}: a ranged mob needs a bolt`)
    }
    if (def.bolt !== undefined) {
      if (!(BOLTS as readonly string[]).includes(def.bolt.missile)) {
        fail(`${at}: the bolt must be one of ${BOLTS.join(', ')}`)
      }
      range('bolt.damage', def.bolt.damage)
    }
    for (const effect of def.onHit ?? []) {
      if (!Content.hasClass(effect.buff)) {
        fail(`${at}: there is no buff "${effect.buff}"`)
      }
    }
    for (const list of [def.resistances, def.immunities]) {
      for (const cls of list ?? []) {
        if (!Content.hasClass(cls)) {
          fail(`${at}: there is no class "${cls}"`)
        }
      }
    }
    for (const loot of (def.loot === undefined || def.loot === null ? [] : [def.loot]) as LootDef[]) {
      if ('item' in loot && !Content.hasClass(loot.item)) {
        fail(`${at}: there is no item "${loot.item}"`)
      }
      if ('category' in loot && !Content.hasLootCategory(loot.category)) {
        fail(`${at}: there is no loot category "${loot.category}"`)
      }
    }
    const look = def.look
    if (look !== undefined) {
      if (!image(look.texture)) {
        fail(`${at}: there is no image "${look.texture}"`)
      }
      if (
        !Array.isArray(look.frame) ||
        look.frame.length !== 2 ||
        !look.frame.every((n) => Number.isInteger(n) && n > 0)
      ) {
        fail(`${at}: look.frame must be [width, height]`)
      }
      for (const anim of ['idle', 'run', 'attack', 'die'] as const) {
        const a = look[anim]
        if (
          a === undefined ||
          typeof a.fps !== 'number' ||
          !Array.isArray(a.frames) ||
          a.frames.length === 0
        ) {
          fail(`${at}: look.${anim} needs fps and frames`)
        }
      }
    }
  }
}
