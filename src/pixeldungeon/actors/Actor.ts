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

import type { Bundlable, Bundle } from '@/watabou/utils/Bundle'
import { SparseArray } from '@/watabou/utils/SparseArray'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Statistics } from '@/pixeldungeon/Statistics'
import { Level } from '@/pixeldungeon/levels/Level'
import type { Blob } from './blobs/Blob'
import type { Buff } from './buffs/Buff'
import type { Char } from './Char'
import type { Mob } from './mobs/Mob'

/** Java's `Float.MAX_VALUE`, used as the "never acts again" sentinel. */
const FLOAT_MAX = 3.4028234663852886e38
const FLOAT_MIN = 1.4e-45

/**
 * The turn scheduler.
 *
 * Every actor carries a `time`; `process` repeatedly picks whichever has the
 * smallest and lets it act, so a slow creature simply accumulates time faster
 * and acts less often. `now` is the current game clock.
 */
export abstract class Actor implements Bundlable {
  public static readonly TICK = 1

  private time = 0

  private actorId = 0

  protected abstract act(): boolean

  protected spend(time: number): void {
    this.time += time
  }

  protected postpone(time: number): void {
    if (this.time < Actor.now + time) {
      this.time = Actor.now + time
    }
  }

  protected cooldown(): number {
    return this.time - Actor.now
  }

  protected diactivate(): void {
    this.time = FLOAT_MAX
  }

  protected onAdd(): void {}

  /**
   * Upstream tests `actor instanceof Char` in several places. In ES modules a
   * base class cannot import its own subclass at runtime — directly, or through
   * a module it imports (Actor -> Dungeon -> Char was the second case) — or
   * Char's `extends Actor` runs before Actor exists. So Char identifies itself
   * by overriding this, and anything inside the cycle uses it instead of
   * `instanceof Char`. No upstream counterpart.
   */
  public asChar(): Char | null {
    return null
  }

  protected onRemove(): void {}

  private static readonly TIME = 'time'
  private static readonly ID = 'id'

  public storeInBundle(bundle: Bundle): void {
    bundle.put(Actor.TIME, this.time)
    bundle.put(Actor.ID, this.actorId)
  }

  public restoreFromBundle(bundle: Bundle): void {
    this.time = bundle.getFloat(Actor.TIME)
    this.actorId = bundle.getInt(Actor.ID)
  }

  /** Upstream `id()`; renamed away from the `id` field. */
  public id(): number {
    if (this.actorId > 0) {
      return this.actorId
    }
    let max = 0
    for (const a of Actor.all) {
      if (a.actorId > max) {
        max = a.actorId
      }
    }
    return (this.actorId = max + 1)
  }

  // **********************
  // *** Static members ***

  private static all = new Set<Actor>()
  private static current: Actor | null = null

  private static ids = new SparseArray<Actor>()

  private static now = 0

  /**
   * Upstream sizes this at class-init from `Level.LENGTH`. Doing that here would
   * read Level during module evaluation and trip the import cycle, so it is
   * allocated lazily instead.
   */
  private static charsArray: (Char | null)[] | null = null

  private static chars(): (Char | null)[] {
    if (Actor.charsArray === null) {
      Actor.charsArray = new Array<Char | null>(Level.LENGTH).fill(null)
    }
    return Actor.charsArray
  }

  public static clear(): void {
    Actor.now = 0

    Actor.chars().fill(null)
    Actor.all.clear()

    Actor.ids.clear()
  }

  public static fixTime(): void {
    if (Dungeon.hero !== null && Actor.all.has(Dungeon.hero)) {
      Statistics.duration += Actor.now
    }

    let min = FLOAT_MAX
    for (const a of Actor.all) {
      if (a.time < min) {
        min = a.time
      }
    }
    for (const a of Actor.all) {
      a.time -= min
    }
    Actor.now = 0
  }

  public static init(): void {
    Actor.addDelayed(Dungeon.hero as Actor, -FLOAT_MIN)

    for (const mob of Dungeon.level.mobs) {
      Actor.add(mob as Actor)
    }

    for (const blob of Dungeon.level.blobs.values()) {
      Actor.add(blob as Actor)
    }

    Actor.current = null
  }

  public static occupyCell(ch: Char): void {
    Actor.chars()[ch.pos] = ch
  }

  public static freeCell(pos: number): void {
    Actor.chars()[pos] = null
  }

  public next(): void {
    if (Actor.current === this) {
      Actor.current = null
    }
  }

  public static process(): void {
    if (Actor.current !== null) {
      return
    }

    const chars = Actor.chars()
    let doNext: boolean

    do {
      Actor.now = FLOAT_MAX
      Actor.current = null

      chars.fill(null)

      for (const actor of Actor.all) {
        if (actor.time < Actor.now) {
          Actor.now = actor.time
          Actor.current = actor
        }

        const ch = actor.asChar()
        if (ch !== null) {
          chars[ch.pos] = ch
        }
      }

      if (Actor.current !== null) {
        const current = Actor.current
        const currentChar = current.asChar()
        if (currentChar !== null && currentChar.sprite !== null && currentChar.sprite.isMoving) {
          // If it's character's turn to act, but its sprite
          // is moving, wait till the movement is over
          Actor.current = null
          break
        }

        doNext = current.act()
        if (doNext && Dungeon.hero !== null && !Dungeon.hero.isAlive()) {
          doNext = false
          Actor.current = null
        }
      } else {
        doNext = false
      }
    } while (doNext)
  }

  public static add(actor: Actor): void {
    Actor.addAt(actor, Actor.now)
  }

  public static addDelayed(actor: Actor, delay: number): void {
    Actor.addAt(actor, Actor.now + delay)
  }

  private static addAt(actor: Actor, time: number): void {
    if (Actor.all.has(actor)) {
      return
    }

    if (actor.actorId > 0) {
      Actor.ids.put(actor.actorId, actor)
    }

    Actor.all.add(actor)
    actor.time += time
    actor.onAdd()

    const ch = actor.asChar()
    if (ch !== null) {
      Actor.chars()[ch.pos] = ch
      for (const buff of ch.buffs()) {
        Actor.all.add(buff as Actor)
        ;(buff as Actor).onAdd()
      }
    }
  }

  public static remove(actor: Actor | null): void {
    if (actor !== null) {
      Actor.all.delete(actor)
      actor.onRemove()

      if (actor.actorId > 0) {
        Actor.ids.remove(actor.actorId)
      }
    }
  }

  public static findChar(pos: number): Char | null {
    return Actor.chars()[pos]
  }

  public static findById(id: number): Actor | null {
    return Actor.ids.get(id)
  }

  public static allActors(): Set<Actor> {
    return Actor.all
  }
}
