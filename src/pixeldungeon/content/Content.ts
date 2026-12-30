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

import { nameOfClass, typeForName } from '@/java/registry'
import { ITEMS } from './items'
import { SPRITES } from './sprites'
import { HERO_CLASS_DEFS, SUBCLASS_DEFS } from './heroes'
import { LEVELS } from './levels'
import { LOOT } from './loot'
import { MOBS } from './mobs'
import { SPAWNS } from './spawns'
import { Strings } from './Strings'
import type {
  HeroClassDef,
  ItemDef,
  LevelsDef,
  LevelsLayer,
  LootCategoryDef,
  MobDef,
  RegionDef,
  SpawnsDef,
  SpriteDef,
  SubClassDef,
} from './types'

const PACKAGE = 'com.watabou.pixeldungeon.'

/**
 * The game's content, as data: upstream's, with any mods laid over it.
 *
 * Every lookup goes through here, so a mod's change shows wherever the game
 * reads that piece of content. A layer replaces the fields it names and
 * leaves the rest.
 *
 * Web addition (PORTING.md, "Divergences"); no upstream counterpart.
 */
export class Content {
  private constructor() {}

  private static mobs = new Map<string, MobDef>(Object.entries(MOBS))
  private static spawnTable: SpawnsDef = SPAWNS
  private static items = new Map<string, ItemDef>(Object.entries(ITEMS))
  private static sprites = new Map<string, SpriteDef>(Object.entries(SPRITES))
  private static loot = new Map<string, LootCategoryDef>(Object.entries(LOOT))
  private static levelTable: LevelsDef = LEVELS
  private static heroClasses = new Map<string, HeroClassDef>(Object.entries(HERO_CLASS_DEFS))
  private static subClasses = new Map<string, SubClassDef>(Object.entries(SUBCLASS_DEFS))
  /** Regions with their defaults filled in, by level class id. */
  private static readonly regions = new Map<string, Required<RegionDef>>()

  /** Bumped on every change, so what is built from content knows to rebuild. */
  public static version = 0

  /** Resolved class lists, by the array they came from. */
  private static readonly classSets = new WeakMap<readonly string[], Set<unknown>>()

  public static mob(id: string): MobDef {
    const def = Content.mobs.get(id)
    if (def === undefined) {
      throw new Error(`No mob named "${id}" in the content`)
    }
    return def
  }

  public static hasMob(id: string): boolean {
    return Content.mobs.has(id)
  }

  public static mobIds(): string[] {
    return [...Content.mobs.keys()]
  }

  /** Lays `defs` over the mobs: fields named replace, new ids are added. */
  public static layerMobs(defs: Readonly<Record<string, MobDef>>): void {
    for (const [id, def] of Object.entries(defs)) {
      Content.mobs.set(id, { ...Content.mobs.get(id), ...def })
      if (id.includes(':')) {
        // Made now, so a save naming it finds it before anything spawns one.
        Content.mobClass(id)
      }
    }
    Content.version++
  }

  private static makeDataMob: ((id: string) => unknown) | null = null
  private static makeDataSprite: ((id: string) => unknown) | null = null
  private static readonly dataMobs = new Map<string, unknown>()
  private static readonly dataSprites = new Map<string, unknown>()

  /** DataMob hands over how to make a class for a mob from data alone. */
  public static useDataMobs(make: (id: string) => unknown): void {
    Content.makeDataMob = make
  }

  /** DataMobSprite does the same for a look. */
  public static useDataSprites(make: (id: string) => unknown): void {
    Content.makeDataSprite = make
  }

  /**
   * The class of the mob `id`. Upstream's are their classes (`Yog.Larva` is
   * `Yog$Larva`); a mod's (`mymod:Slime`) gets a DataMob of its own, made once
   * and registered under the id, so saves name it.
   */
  public static mobClass<T = unknown>(id: string): T {
    if (id.includes(':')) {
      // A code mod's own class, if it named one; else a DataMob of its own.
      const own = typeForName(id)
      if (own !== undefined && !Content.dataMobs.has(id)) {
        return own as T
      }
      let cls = Content.dataMobs.get(id)
      if (cls === undefined) {
        Content.mob(id) // it has to exist
        if (Content.makeDataMob === null) {
          throw new Error('DataMob is not loaded')
        }
        cls = Content.makeDataMob(id)
        Content.dataMobs.set(id, cls)
      }
      return cls as T
    }
    const direct = typeForName(PACKAGE + 'actors.mobs.' + id)
    if (direct !== undefined) {
      return direct as T
    }
    const dot = id.lastIndexOf('.')
    return Content.classOf<T>('actors.mobs.' + id.slice(0, dot) + '$' + id.slice(dot + 1))
  }

  /** The sprite class for a mob whose entry has a `look`. */
  public static lookClass<T = unknown>(id: string): T {
    let cls = Content.dataSprites.get(id)
    if (cls === undefined) {
      if (Content.makeDataSprite === null) {
        throw new Error('DataMobSprite is not loaded')
      }
      cls = Content.makeDataSprite(id)
      Content.dataSprites.set(id, cls)
    }
    return cls as T
  }

  /** The item entry `id`: none, for an item with nothing in data. */
  public static item(id: string): ItemDef {
    return Content.items.get(id) ?? {}
  }

  /** Whether `id` names a loaded item class (`plants.Firebloom.Seed` is `Firebloom$Seed`). */
  public static hasItemClass(id: string): boolean {
    const dot = id.lastIndexOf('.')
    return Content.hasClass(id) || (dot > 0 && Content.hasClass(id.slice(0, dot) + '$' + id.slice(dot + 1)))
  }

  public static hasItem(id: string): boolean {
    return Content.items.has(id)
  }

  public static itemIds(): string[] {
    return [...Content.items.keys()]
  }

  /** Lays entries over the items: the fields named replace. */
  public static layerItems(defs: Readonly<Record<string, ItemDef>>): void {
    for (const [id, def] of Object.entries(defs)) {
      Content.items.set(id, { ...Content.items.get(id), ...def })
    }
    Content.version++
  }

  /** The sprite entry `id` (`sprites.RatSprite`). */
  public static sprite(id: string): SpriteDef {
    const def = Content.sprites.get(id)
    if (def === undefined) {
      throw new Error(`No sprite named "${id}" in the content`)
    }
    return def
  }

  public static hasSprite(id: string): boolean {
    return Content.sprites.has(id)
  }

  /** Lays entries over the sprites: the fields named replace, animations by name. */
  public static layerSprites(defs: Readonly<Record<string, Partial<SpriteDef>>>): void {
    for (const [id, def] of Object.entries(defs)) {
      const below = Content.sprite(id)
      Content.sprites.set(id, { ...below, ...def, anims: { ...below.anims, ...def.anims } })
    }
    Content.version++
  }

  public static spawns(): SpawnsDef {
    return Content.spawnTable
  }

  /** Lays `def` over the spawns: depths named are replaced, rare variants merged. */
  public static layerSpawns(def: Partial<SpawnsDef>): void {
    const t = Content.spawnTable
    Content.spawnTable = {
      depths: { ...t.depths, ...def.depths },
      otherwise: def.otherwise ?? t.otherwise,
      rareOneIn: def.rareOneIn ?? t.rareOneIn,
      rare: { ...t.rare, ...def.rare },
    }
    Content.version++
  }

  public static hasLootCategory(category: string): boolean {
    return Content.loot.has(category)
  }

  public static lootCategory(category: string): LootCategoryDef {
    const def = Content.loot.get(category)
    if (def === undefined) {
      throw new Error(`No loot category "${category}" in the content`)
    }
    return def
  }

  /** Lays rows over the loot categories: the fields named replace. */
  public static layerLoot(defs: Readonly<Record<string, Partial<LootCategoryDef>>>): void {
    for (const [category, def] of Object.entries(defs)) {
      Content.loot.set(category, { ...Content.lootCategory(category), ...def })
    }
    Content.version++
  }

  public static levels(): LevelsDef {
    return Content.levelTable
  }

  /**
   * A level class's region (`levels.SewerLevel`), with the defaults for what
   * it leaves out: a code mod's level class needs no entry. A texture left
   * out is null, as upstream's Level.tilesTex.
   */
  public static region(id: string): Required<RegionDef> {
    let region = Content.regions.get(id)
    if (region === undefined) {
      const d = Content.levelTable.defaults
      const own = Content.levelTable.regions[id] ?? {}
      region = {
        tiles: own.tiles ?? d.tiles ?? (null as unknown as string),
        waterTiles: own.waterTiles ?? d.waterTiles ?? (null as unknown as string),
        water: own.water ?? d.water,
        grass: own.grass ?? d.grass,
        traps: { ...d.traps, ...own.traps },
        rooms: own.rooms ?? d.rooms,
      }
      Content.regions.set(id, region)
    }
    return region
  }

  /** Lays `def` over the levels: depths named are replaced, and a region's fields named. */
  public static layerLevels(def: LevelsLayer): void {
    const t = Content.levelTable
    const regions: Record<string, RegionDef> = { ...t.regions }
    for (const [id, region] of Object.entries(def.regions ?? {})) {
      const old = regions[id] ?? {}
      regions[id] = { ...old, ...region, traps: { ...old.traps, ...region.traps } }
    }
    Content.levelTable = {
      floors: { ...t.floors, ...def.floors },
      below: def.below ?? t.below,
      specials: def.specials ?? t.specials,
      regions,
      defaults: t.defaults,
    }
    Content.regions.clear()
    Content.version++
  }

  /** The hero classes, upstream's four first, then mods' in the order added. */
  public static heroClassIds(): string[] {
    return [...Content.heroClasses.keys()]
  }

  public static hasHeroClass(id: string): boolean {
    return Content.heroClasses.has(id)
  }

  public static heroClass(id: string): HeroClassDef {
    const def = Content.heroClasses.get(id)
    if (def === undefined) {
      throw new Error(`No hero class "${id}" in the content`)
    }
    return def
  }

  public static hasSubClass(id: string): boolean {
    return Content.subClasses.has(id)
  }

  public static subClass(id: string): SubClassDef {
    const def = Content.subClasses.get(id)
    if (def === undefined) {
      throw new Error(`No subclass "${id}" in the content`)
    }
    return def
  }

  /**
   * Lays classes and subclasses over the content: an entry named replaces
   * the fields it names; a new id (a mod's namespace) adds one, and needs
   * every field a class must have.
   */
  public static layerHeroes(
    classes: Readonly<Record<string, Partial<HeroClassDef>>>,
    subs: Readonly<Record<string, Partial<SubClassDef>>>,
  ): void {
    for (const [id, def] of Object.entries(classes)) {
      Content.heroClasses.set(id, { ...(Content.heroClasses.get(id) ?? ({} as HeroClassDef)), ...def })
    }
    for (const [id, def] of Object.entries(subs)) {
      Content.subClasses.set(id, { ...(Content.subClasses.get(id) ?? ({} as SubClassDef)), ...def })
    }
    Content.version++
  }

  /** Back to upstream's content alone. */
  public static reset(): void {
    Content.mobs = new Map(Object.entries(MOBS))
    Content.spawnTable = SPAWNS
    Content.items = new Map(Object.entries(ITEMS))
    Content.sprites = new Map(Object.entries(SPRITES))
    Strings.reset()
    Content.loot = new Map(Object.entries(LOOT))
    Content.levelTable = LEVELS
    Content.regions.clear()
    Content.heroClasses = new Map(Object.entries(HERO_CLASS_DEFS))
    Content.subClasses = new Map(Object.entries(SUBCLASS_DEFS))
    Content.version++
  }

  /** A class named in data: `items.Gold` is `com.watabou.pixeldungeon.items.Gold`. */
  public static classOf<T = unknown>(id: string): T {
    const ctor = typeForName(id.includes(':') ? id : PACKAGE + id)
    if (ctor === undefined) {
      throw new Error(`Content names a class that isn't loaded: "${id}"`)
    }
    return ctor as T
  }

  /** How data names an object's class: `levels.SewerLevel`, `mymod:IceLevel`. */
  public static idOf(o: object): string {
    const name = nameOfClass(o.constructor as never)
    if (name === undefined) {
      throw new Error(`Content cannot name a class that isn't registered: ${o.constructor.name}`)
    }
    return name.startsWith(PACKAGE) ? name.slice(PACKAGE.length) : name
  }

  /** Whether a class named in data is loaded. */
  public static hasClass(id: string): boolean {
    return typeForName(id.includes(':') ? id : PACKAGE + id) !== undefined
  }

  /** The classes a list names, as one set, resolved once per list. */
  public static classSet(ids: readonly string[]): Set<unknown> {
    let set = Content.classSets.get(ids)
    if (set === undefined) {
      set = new Set(ids.map((id) => Content.classOf(id)))
      Content.classSets.set(ids, set)
    }
    return set
  }
}
