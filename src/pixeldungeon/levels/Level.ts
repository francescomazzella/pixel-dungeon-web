/*
 * Pixel Dungeon
 * Copyright (C) 2012-2015 Oleg Dolya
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

import { idiv } from '@/java/lang'
import { notPorted, skipped } from '@/java/notPorted'
import type { Bundlable, Bundle } from '@/watabou/utils/Bundle'
import type { Char } from '@/pixeldungeon/actors/Char'
import type { Blob } from '@/pixeldungeon/actors/blobs/Blob'
import type { Mob } from '@/pixeldungeon/actors/mobs/Mob'
import type { NoArgType } from '@/java/lang'
import { Challenges } from '@/pixeldungeon/Challenges'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Terrain } from './Terrain'

export type Feeling = 'NONE' | 'CHASM' | 'WATER' | 'GRASS'

/**
 * PARTIAL PORT — vertical slice.
 *
 * The grid and its derived flag maps are ported in full; level *generation*,
 * item and mob population, and field of view are not yet.
 *
 * Cells are a single index, `y * WIDTH + x`. Note that `pos / WIDTH` is integer
 * division upstream — see `idiv`.
 */
export abstract class Level implements Bundlable {
  public static readonly WIDTH = 32
  public static readonly HEIGHT = 32
  public static readonly LENGTH = Level.WIDTH * Level.HEIGHT

  public static readonly NEIGHBOURS4: readonly number[] = [-Level.WIDTH, +1, +Level.WIDTH, -1]
  public static readonly NEIGHBOURS8: readonly number[] = [
    +1,
    -1,
    +Level.WIDTH,
    -Level.WIDTH,
    +1 + Level.WIDTH,
    +1 - Level.WIDTH,
    -1 + Level.WIDTH,
    -1 - Level.WIDTH,
  ]
  public static readonly NEIGHBOURS9: readonly number[] = [0, ...Level.NEIGHBOURS8]

  protected static readonly TIME_TO_RESPAWN = 50

  public static resizingNeeded = false
  public static loadedMapSize = 0

  public map: number[] = new Array<number>(Level.LENGTH).fill(Terrain.WALL)
  public visited: boolean[] = new Array<boolean>(Level.LENGTH).fill(false)
  public mapped: boolean[] = new Array<boolean>(Level.LENGTH).fill(false)

  public viewDistance = Dungeon.isChallenged(Challenges.DARKNESS) ? 3 : 8

  public static fieldOfView: boolean[] = new Array<boolean>(Level.LENGTH).fill(false)

  public static passable: boolean[] = new Array<boolean>(Level.LENGTH).fill(false)
  public static losBlocking: boolean[] = new Array<boolean>(Level.LENGTH).fill(false)
  public static flamable: boolean[] = new Array<boolean>(Level.LENGTH).fill(false)
  public static secret: boolean[] = new Array<boolean>(Level.LENGTH).fill(false)
  public static solid: boolean[] = new Array<boolean>(Level.LENGTH).fill(false)
  public static avoid: boolean[] = new Array<boolean>(Level.LENGTH).fill(false)
  public static water: boolean[] = new Array<boolean>(Level.LENGTH).fill(false)
  public static pit: boolean[] = new Array<boolean>(Level.LENGTH).fill(false)

  public static discoverable: boolean[] = new Array<boolean>(Level.LENGTH).fill(false)

  public feeling: Feeling = 'NONE'

  public entrance = 0
  public exit = 0

  public mobs = new Set<Mob>()
  public blobs = new Map<NoArgType<Blob>, Blob>()

  // Not ported yet: heaps, plants, itemsToSpawn — they arrive with the items package.

  public color1 = 0x004400
  public color2 = 0x88cc44

  private static readonly MAP = 'map'
  private static readonly VISITED = 'visited'
  private static readonly MAPPED = 'mapped'
  private static readonly ENTRANCE = 'entrance'
  private static readonly EXIT = 'exit'

  public create(): void {
    notPorted('Level.create (level generation)')
  }

  /** Derives the boolean grids from `map`, then seals the outer border. */
  protected buildFlagMaps(): void {
    for (let i = 0; i < Level.LENGTH; i++) {
      const flags = Terrain.flags[this.map[i]]
      Level.passable[i] = (flags & Terrain.PASSABLE) !== 0
      Level.losBlocking[i] = (flags & Terrain.LOS_BLOCKING) !== 0
      Level.flamable[i] = (flags & Terrain.FLAMABLE) !== 0
      Level.secret[i] = (flags & Terrain.SECRET) !== 0
      Level.solid[i] = (flags & Terrain.SOLID) !== 0
      Level.avoid[i] = (flags & Terrain.AVOID) !== 0
      Level.water[i] = (flags & Terrain.LIQUID) !== 0
      Level.pit[i] = (flags & Terrain.PIT) !== 0
    }

    // The border is never walkable — this is what keeps PathFinder's neighbour
    // lookups from running off the ends of the arrays.
    const lastRow = Level.LENGTH - Level.WIDTH
    for (let i = 0; i < Level.WIDTH; i++) {
      Level.passable[i] = Level.avoid[i] = false
      Level.passable[lastRow + i] = Level.avoid[lastRow + i] = false
    }
    for (let i = Level.WIDTH; i < lastRow; i += Level.WIDTH) {
      Level.passable[i] = Level.avoid[i] = false
      Level.passable[i + Level.WIDTH - 1] = Level.avoid[i + Level.WIDTH - 1] = false
    }

    // Upstream then rewrites water and chasm tiles to their stitched variants
    // via getWaterTile/getPitTile; that needs the tile-visual rules.
    skipped('Level.buildFlagMaps water/pit tile stitching')
  }

  public updateFieldOfView(c: Char): boolean[] {
    // Needs ShadowCaster plus the Blindness/Shadows/MindVision buffs.
    skipped('Level.updateFieldOfView (ShadowCaster + vision buffs)')
    return Level.fieldOfView
  }

  public static distance(a: number, b: number): number {
    const ax = a % Level.WIDTH
    const ay = idiv(a, Level.WIDTH)
    const bx = b % Level.WIDTH
    const by = idiv(b, Level.WIDTH)
    return Math.max(Math.abs(ax - bx), Math.abs(ay - by))
  }

  public static adjacent(a: number, b: number): boolean {
    const diff = Math.abs(a - b)
    return diff === 1 || diff === Level.WIDTH || diff === Level.WIDTH + 1 || diff === Level.WIDTH - 1
  }

  public storeInBundle(bundle: Bundle): void {
    bundle.put(Level.MAP, this.map)
    bundle.put(Level.VISITED, this.visited)
    bundle.put(Level.MAPPED, this.mapped)
    bundle.put(Level.ENTRANCE, this.entrance)
    bundle.put(Level.EXIT, this.exit)
    skipped('Level.storeInBundle heaps/plants/mobs/blobs')
  }

  public restoreFromBundle(bundle: Bundle): void {
    this.map = bundle.getIntArray(Level.MAP) ?? this.map
    this.visited = bundle.getBooleanArray(Level.VISITED) ?? this.visited
    this.mapped = bundle.getBooleanArray(Level.MAPPED) ?? this.mapped
    this.entrance = bundle.getInt(Level.ENTRANCE)
    this.exit = bundle.getInt(Level.EXIT)
    skipped('Level.restoreFromBundle heaps/plants/mobs/blobs')

    this.buildFlagMaps()
  }
}
