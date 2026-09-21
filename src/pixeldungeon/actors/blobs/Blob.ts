/*
 * Pixel Dungeon
 * Copyright (C) 2012-2015 Oleg Dolya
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

import { idiv, type NoArgType } from '@/java/lang'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { BlobEmitter } from '@/pixeldungeon/effects/BlobEmitter'
import { Level } from '@/pixeldungeon/levels/Level'
import { BArray } from '@/pixeldungeon/utils/BArray'
import { Actor } from '../Actor'

/**
 * A gas or liquid spread over the level: one integer per cell, diffused a step
 * each turn.
 *
 * The map constants are getters rather than fields so that loading this module
 * never depends on Level having finished evaluating (PORTING.md, "static
 * initialisers inside the cycle must become getters").
 */
export class Blob extends Actor {
  public static get WIDTH(): number {
    return Level.WIDTH
  }

  public static get HEIGHT(): number {
    return Level.HEIGHT
  }

  public static get LENGTH(): number {
    return Level.LENGTH
  }

  public volume = 0

  public cur: number[]
  protected off: number[]

  /** Set by BlobEmitter when the scene gives this blob one. */
  public emitter: BlobEmitter | null = null

  /**
   * Upstream's constructor is protected and every blob is made by reflection;
   * here `seed` calls `new type()` through a `NoArgType`, so it has to be
   * reachable.
   */
  constructor() {
    super()

    this.cur = new Array<number>(Blob.LENGTH).fill(0)
    this.off = new Array<number>(Blob.LENGTH).fill(0)

    this.volume = 0
  }

  private static readonly CUR = 'cur'
  private static readonly START = 'start'

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)

    if (this.volume > 0) {
      let start: number
      for (start = 0; start < Blob.LENGTH; start++) {
        if (this.cur[start] > 0) {
          break
        }
      }
      let end: number
      for (end = Blob.LENGTH - 1; end > start; end--) {
        if (this.cur[end] > 0) {
          break
        }
      }

      bundle.put(Blob.START, start)
      bundle.put(Blob.CUR, this.trim(start, end + 1))
    }
  }

  private trim(start: number, end: number): number[] {
    return this.cur.slice(start, end)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)

    const data = bundle.getIntArray(Blob.CUR)
    if (data !== null) {
      const start = bundle.getInt(Blob.START)
      for (let i = 0; i < data.length; i++) {
        this.cur[i + start] = data[i]
        this.volume += data[i]
      }
    }

    if (Level.resizingNeeded) {
      const cur = new Array<number>(Level.LENGTH).fill(0)

      const loadedMapSize = Level.loadedMapSize
      for (let i = 0; i < loadedMapSize; i++) {
        for (let j = 0; j < loadedMapSize; j++) {
          cur[i * Level.WIDTH + j] = this.cur[i * loadedMapSize + j]
        }
      }

      this.cur = cur
    }
  }

  protected override act(): boolean {
    this.spend(Actor.TICK)

    if (this.volume > 0) {
      this.volume = 0
      this.evolve()

      const tmp = this.off
      this.off = this.cur
      this.cur = tmp
    }

    return true
  }

  public use(emitter: BlobEmitter): void {
    this.emitter = emitter
  }

  protected evolve(): void {
    const notBlocking = BArray.not(Level.solid, null)
    const WIDTH = Blob.WIDTH

    for (let i = 1; i < Blob.HEIGHT - 1; i++) {
      const from = i * WIDTH + 1
      const to = from + WIDTH - 2

      for (let pos = from; pos < to; pos++) {
        if (notBlocking[pos]) {
          let count = 1
          let sum = this.cur[pos]

          if (notBlocking[pos - 1]) {
            sum += this.cur[pos - 1]
            count++
          }
          if (notBlocking[pos + 1]) {
            sum += this.cur[pos + 1]
            count++
          }
          if (notBlocking[pos - WIDTH]) {
            sum += this.cur[pos - WIDTH]
            count++
          }
          if (notBlocking[pos + WIDTH]) {
            sum += this.cur[pos + WIDTH]
            count++
          }

          const value = sum >= count ? idiv(sum, count) - 1 : 0
          this.off[pos] = value

          this.volume += value
        } else {
          this.off[pos] = 0
        }
      }
    }
  }

  public seed(cell: number, amount: number): void {
    this.cur[cell] += amount
    this.volume += amount
  }

  public clear(cell: number): void {
    this.volume -= this.cur[cell]
    this.cur[cell] = 0
  }

  public tileDesc(): string | null {
    return null
  }

  /** Upstream `seed( int, int, Class<T> )`: fetch this level's blob of that kind, or make one. */
  public static seed<T extends Blob>(cell: number, amount: number, type: NoArgType<T>): T {
    let gas = Dungeon.level.blobs.get(type) as T | undefined
    if (gas === undefined) {
      gas = new type()
      Dungeon.level.blobs.set(type, gas)
    }

    gas.seed(cell, amount)

    return gas
  }
}
