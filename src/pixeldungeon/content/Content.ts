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

import { typeForName } from '@/java/registry'
import { ITEMS } from './items'
import { SPRITES } from './sprites'
import { LOOT } from './loot'
import { MOBS } from './mobs'
import { SPAWNS } from './spawns'
import { Strings } from './Strings'
import type { ItemDef, LootCategoryDef, MobDef, SpawnsDef, SpriteDef } from './types'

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

  /** Back to upstream's content alone. */
  public static reset(): void {
    Content.mobs = new Map(Object.entries(MOBS))
    Content.spawnTable = SPAWNS
    Content.items = new Map(Object.entries(ITEMS))
    Content.sprites = new Map(Object.entries(SPRITES))
    Strings.reset()
    Content.loot = new Map(Object.entries(LOOT))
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
