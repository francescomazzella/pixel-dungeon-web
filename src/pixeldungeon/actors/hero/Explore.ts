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

import { text } from '@/pixeldungeon/content/Strings'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Level } from '@/pixeldungeon/levels/Level'
import { GLog } from '@/pixeldungeon/utils/GLog'

const TXT_ENEMY = (): string => text('actors.hero.Explore.TXT_ENEMY')
const TXT_HURT = (): string => text('actors.hero.Explore.TXT_HURT')
const TXT_DONE = (): string => text('actors.hero.Explore.TXT_DONE')
const TXT_NO_STAIRS = (): string => text('actors.hero.Explore.TXT_NO_STAIRS')

/** What a level shows the hero, for finding where to explore next. */
export interface ExploreView {
  /** Where the hero may walk: passable, not to be avoided, and known. */
  walkable(cell: number): boolean
  /** Whether the hero knows what is at the cell (seen, or mapped). */
  known(cell: number): boolean
  /** Whether there is an item to pick up at the cell, in view. */
  item(cell: number): boolean
}

/**
 * Auto-explore and travel. Web addition (PORTING.md, "Quality of life").
 *
 * Exploring walks the hero, a step a frame while he is ready, to the nearest
 * item in view or else the nearest known cell beside unknown ground, as a
 * tap there would. It stops when an enemy is in view, when he is hurt, when
 * the floor changes, when the player does anything else, or when nothing is
 * left within reach. Travel walks to a known staircase and takes it, as a
 * tap on it does.
 */
export class Explore {
  private constructor() {}

  private static active = false
  private static depth = 0
  private static hp = 0
  /** Item cells he went to and could not clear (a full pack): not again. */
  private static tried = new Set<number>()
  /** Cells he could find no way to (someone in the way): not again this time. */
  private static unreachable = new Set<number>()

  /** Where exploring gave up going (tests). */
  public static skipped(): ReadonlySet<number> {
    return Explore.unreachable
  }

  public static isActive(): boolean {
    return Explore.active
  }

  public static start(): void {
    const hero = Dungeon.hero
    if (hero === null || !hero.isAlive()) {
      return
    }
    if (Explore.enemyInView()) {
      GLog.w(TXT_ENEMY())
      return
    }
    Explore.active = true
    Explore.depth = Dungeon.depth
    Explore.hp = hero.HP
    Explore.tried.clear()
    Explore.unreachable.clear()
  }

  public static stop(): void {
    Explore.active = false
  }

  /** One step, if exploring and the hero is ready (GameScene.update). */
  public static step(): void {
    const hero = Dungeon.hero
    if (!Explore.active || hero === null || !hero.ready || hero.paralysed) {
      return
    }
    const halt = (message: string | null): void => {
      Explore.active = false
      if (message !== null) {
        GLog.w(message)
      }
    }
    if (!hero.isAlive() || Dungeon.depth !== Explore.depth) {
      return halt(null)
    }
    if (Explore.enemyInView()) {
      return halt(TXT_ENEMY())
    }
    if (hero.HP < Explore.hp) {
      return halt(TXT_HURT())
    }
    Explore.hp = hero.HP

    // Stood on an item and it is still there: the pack is full, or it can't be taken.
    if (Dungeon.level.heaps.get(hero.pos) !== null) {
      Explore.tried.add(hero.pos)
    }
    const target = Explore.next(hero.pos, Explore.view(), Explore.unreachable)
    if (target === -1) {
      return halt(TXT_DONE())
    }
    // Exploring never attacks or talks: someone where he would go stops it.
    if (Actor.findChar(target) !== null) {
      return halt(TXT_ENEMY())
    }
    const from = hero.pos
    if (hero.handle(target)) {
      hero.next()
    } else if (hero.pos === from) {
      // No way there now (someone in a corridor): the next place instead.
      Explore.unreachable.add(target)
    }
  }

  /** Walks to the stairs down (`down`) or up, if he knows where they are, and takes them. */
  public static travel(down: boolean): void {
    const hero = Dungeon.hero
    if (hero === null || !hero.ready) {
      return
    }
    Explore.stop()
    const level = Dungeon.level
    const cell = down ? level.exit : level.entrance
    if (cell < 0 || !(level.visited[cell] || level.mapped[cell])) {
      GLog.w(TXT_NO_STAIRS())
      return
    }
    if (hero.handle(cell)) {
      hero.next()
    }
  }

  /**
   * A hostile monster the hero sees now. Counted afresh: his own list of
   * visible enemies is brought up to date only when he acts.
   */
  private static enemyInView(): boolean {
    for (const m of Dungeon.level.mobs) {
      if (m.hostile && Dungeon.visible[m.pos]) {
        return true
      }
    }
    return false
  }

  private static view(): ExploreView {
    const level = Dungeon.level
    return {
      known: (c) => level.visited[c] || level.mapped[c],
      walkable: (c) => Level.passable[c] && !Level.avoid[c] && (level.visited[c] || level.mapped[c]),
      item: (c) => {
        const heap = level.heaps.get(c)
        return heap !== null && heap.type === 'HEAP' && Dungeon.visible[c] && !Explore.tried.has(c)
      },
    }
  }

  /**
   * Where to go from `from`: the nearest walkable item cell, else the
   * nearest walkable cell beside an unknown one; -1 if neither is in reach.
   * Cells in `skip` are passed over.
   * Breadth first over the eight directions, so the nearest by steps.
   */
  public static next(from: number, view: ExploreView, skip: ReadonlySet<number> = new Set()): number {
    const seen = new Uint8Array(Level.LENGTH)
    const queue = [from]
    seen[from] = 1
    let frontier = -1
    for (let i = 0; i < queue.length; i++) {
      const cell = queue[i]!
      if (cell !== from && !skip.has(cell)) {
        if (view.item(cell)) {
          return cell
        }
        if (frontier === -1 && Explore.besideUnknown(cell, view)) {
          frontier = cell
        }
      }
      for (const d of Level.NEIGHBOURS8) {
        const n = cell + d
        if (n >= 0 && n < Level.LENGTH && seen[n] === 0 && view.walkable(n) && Explore.adjacent(cell, n)) {
          seen[n] = 1
          queue.push(n)
        }
      }
    }
    return frontier
  }

  private static besideUnknown(cell: number, view: ExploreView): boolean {
    for (const d of Level.NEIGHBOURS8) {
      const n = cell + d
      if (n >= 0 && n < Level.LENGTH && Explore.adjacent(cell, n) && !view.known(n)) {
        return true
      }
    }
    return false
  }

  /** Neighbours on the map, not wrapped from one row's end to the next. */
  private static adjacent(a: number, b: number): boolean {
    return Math.abs((a % Level.WIDTH) - (b % Level.WIDTH)) <= 1
  }
}
