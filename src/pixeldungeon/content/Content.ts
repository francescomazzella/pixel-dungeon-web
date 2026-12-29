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

import { forName } from '@/java/registry'
import { MOBS } from './mobs'
import type { MobDef } from './types'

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
    }
  }

  /** Back to upstream's content alone. */
  public static reset(): void {
    Content.mobs = new Map(Object.entries(MOBS))
  }

  /** A class named in data: `items.Gold` is `com.watabou.pixeldungeon.items.Gold`. */
  public static classOf<T = unknown>(id: string): T {
    const ctor = forName(id.includes(':') ? id : PACKAGE + id)
    if (ctor === undefined) {
      throw new Error(`Content names a class that isn't loaded: "${id}"`)
    }
    return ctor as T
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
