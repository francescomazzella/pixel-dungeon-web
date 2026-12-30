/*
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

import { toInt } from '@/java/lang'

/**
 * A seeded source: sfc32, its state filled by splitmix32 from the seed. Fast,
 * a long period, and the same numbers on every browser.
 */
class SeededGenerator {
  private a: number
  private b: number
  private c: number
  private d: number

  constructor(seed: number) {
    let x = seed >>> 0
    const mix = (): number => {
      x = (x + 0x9e3779b9) | 0
      let z = x
      z = Math.imul(z ^ (z >>> 16), 0x85ebca6b)
      z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35)
      return (z ^ (z >>> 16)) >>> 0
    }
    this.a = mix()
    this.b = mix()
    this.c = mix()
    this.d = mix()
    // The first outputs of a fresh state are the weakest: let it run in.
    for (let i = 0; i < 12; i++) {
      this.next()
    }
  }

  /** Its state, to carry on from later (`fromState`). */
  public state(): number[] {
    return [this.a, this.b, this.c, this.d]
  }

  public static fromState(state: readonly number[]): SeededGenerator {
    const g = new SeededGenerator(0)
    ;[g.a, g.b, g.c, g.d] = state.map((n) => n >>> 0) as [number, number, number, number]
    return g
  }

  /** A float in [0, 1), as `Random.next()`. */
  public next(): number {
    const t = (((this.a + this.b) | 0) + this.d) | 0
    this.d = (this.d + 1) | 0
    this.a = this.b ^ (this.b >>> 9)
    this.b = (this.c + (this.c << 3)) | 0
    this.c = (this.c << 21) | (this.c >>> 11)
    this.c = (this.c + t) | 0
    return (t >>> 0) / 4294967296
  }
}

/**
 * Upstream is a thin wrapper over `Math.random()`, and with nothing pushed so
 * is this. The overloaded `Float`/`Int`/`element` methods are split into
 * distinctly named variants where TypeScript cannot resolve them by arity.
 *
 * Web addition (PORTING.md, "Divergences"): `pushGenerator` puts a seeded
 * source on top of a stack until `popGenerator`, so a run's floors can be
 * built the same from the same seed.
 */
export class Random {
  private constructor() {}

  /** Seeds are whole numbers in [0, 2^31), a Java int's positive half. */
  public static readonly SEED_LIMIT = 0x80000000

  private static readonly generators: SeededGenerator[] = []

  /**
   * The run's own stream, beneath any pushed: what play draws from. Web
   * addition (PORTING.md, "Replays"): upstream draws from Math.random, so no
   * two plays of a seed went alike; with it, the same seed and the same
   * moves play the same. Null outside a run.
   */
  private static play: SeededGenerator | null = null

  /** Where every other method draws from. */
  private static next(): number {
    const g = Random.generators
    if (g.length > 0) {
      return g[g.length - 1].next()
    }
    return Random.play !== null ? Random.play.next() : Math.random()
  }

  /** Starts the run's stream from `seed`. */
  public static startPlay(seed: number): void {
    Random.play = new SeededGenerator(seed)
  }

  /** The run's stream as it stands, to save; null outside a run. */
  public static playState(): number[] | null {
    return Random.play?.state() ?? null
  }

  /** Carries the run's stream on from a saved state (null: none). */
  public static restorePlay(state: readonly number[] | null): void {
    Random.play = state === null ? null : SeededGenerator.fromState(state)
  }

  /** Draws from `seed` until the matching `popGenerator`. */
  public static pushGenerator(seed: number): void {
    Random.generators.push(new SeededGenerator(seed))
  }

  public static popGenerator(): void {
    Random.generators.pop()
  }

  /** `fn()` with draws from `seed`, the stack put back however it ends. */
  public static withSeed<T>(seed: number, fn: () => T): T {
    Random.pushGenerator(seed)
    try {
      return fn()
    } finally {
      Random.popGenerator()
    }
  }

  /** A fresh seed, from the unseeded source. */
  public static newSeed(): number {
    return Math.floor(Math.random() * Random.SEED_LIMIT)
  }

  /** A seed for one part of a run (a floor, the item names), from its seed. */
  public static deriveSeed(seed: number, part: number): number {
    let h = Math.imul(seed ^ 0x5bd1e995, 0x01000193) ^ Math.imul(part + 0x7f4a7c15, 0x9e3779b1)
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39)
    return ((h ^ (h >>> 15)) >>> 0) % Random.SEED_LIMIT
  }

  public static Float(): number {
    return Random.next()
  }

  public static FloatMax(max: number): number {
    return Random.next() * max
  }

  public static FloatRange(min: number, max: number): number {
    return min + Random.next() * (max - min)
  }

  public static Int(max: number): number {
    return max > 0 ? toInt(Random.next() * max) : 0
  }

  public static IntBetween(min: number, max: number): number {
    return min + toInt(Random.next() * (max - min))
  }

  public static IntRange(min: number, max: number): number {
    return min + toInt(Random.next() * (max - min + 1))
  }

  public static NormalIntRange(min: number, max: number): number {
    return min + toInt(((Random.next() + Random.next()) * (max - min + 1)) / 2)
  }

  /** Weighted pick over an array of weights, returning the chosen index. */
  public static chances(chances: readonly number[]): number {
    const length = chances.length

    let sum = chances[0]
    for (let i = 1; i < length; i++) {
      sum += chances[i]
    }

    const value = Random.FloatMax(sum)
    sum = chances[0]
    for (let i = 0; i < length; i++) {
      if (value < sum) {
        return i
      }
      // Upstream reads chances[i + 1] unguarded; it is unreachable unless every
      // weight is zero, in which case Java throws and we fall through to 0.
      if (i + 1 >= length) {
        break
      }
      sum += chances[i + 1]
    }

    return 0
  }

  /** Weighted pick over a key -> weight map, returning the chosen key. */
  public static chancesMap<K>(chances: Map<K, number>): K | null {
    const values = [...chances.keys()]
    const size = values.length

    const probs = new Array<number>(size)
    let sum = 0
    for (let i = 0; i < size; i++) {
      probs[i] = chances.get(values[i]) as number
      sum += probs[i]
    }

    const value = Random.FloatMax(sum)

    sum = probs[0]
    for (let i = 0; i < size; i++) {
      if (value < sum) {
        return values[i]
      }
      if (i + 1 >= size) {
        break
      }
      sum += probs[i + 1]
    }

    return null
  }

  public static index(collection: { length: number } | { size: number }): number {
    const size = 'length' in collection ? collection.length : collection.size
    return toInt(Random.next() * size)
  }

  public static oneOf<T>(...array: T[]): T {
    return array[toInt(Random.next() * array.length)]
  }

  public static element<T>(array: readonly T[], max: number = array.length): T {
    return array[toInt(Random.next() * max)]
  }

  public static elementOf<T>(collection: Iterable<T>): T | null {
    const array = [...collection]
    return array.length > 0 ? array[Random.Int(array.length)] : null
  }

  public static shuffle<T>(array: T[]): void {
    for (let i = 0; i < array.length - 1; i++) {
      const j = Random.IntBetween(i, array.length)
      if (j !== i) {
        const t = array[i]
        array[i] = array[j]
        array[j] = t
      }
    }
  }

  /** Shuffles two parallel arrays with the same permutation. */
  public static shuffle2<U, V>(u: U[], v: V[]): void {
    for (let i = 0; i < u.length - 1; i++) {
      const j = Random.IntBetween(i, u.length)
      if (j !== i) {
        const ut = u[i]
        u[i] = u[j]
        u[j] = ut

        const vt = v[i]
        v[i] = v[j]
        v[j] = vt
      }
    }
  }
}
