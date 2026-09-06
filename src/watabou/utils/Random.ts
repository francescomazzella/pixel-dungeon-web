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
 * Upstream is a thin wrapper over `Math.random()`, so this port keeps the same
 * source. The overloaded `Float`/`Int`/`element` methods are split into
 * distinctly named variants where TypeScript cannot resolve them by arity.
 */
export class Random {
  private constructor() {}

  public static Float(): number {
    return Math.random()
  }

  public static FloatMax(max: number): number {
    return Math.random() * max
  }

  public static FloatRange(min: number, max: number): number {
    return min + Math.random() * (max - min)
  }

  public static Int(max: number): number {
    return max > 0 ? toInt(Math.random() * max) : 0
  }

  public static IntBetween(min: number, max: number): number {
    return min + toInt(Math.random() * (max - min))
  }

  public static IntRange(min: number, max: number): number {
    return min + toInt(Math.random() * (max - min + 1))
  }

  public static NormalIntRange(min: number, max: number): number {
    return min + toInt(((Math.random() + Math.random()) * (max - min + 1)) / 2)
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
    return toInt(Math.random() * size)
  }

  public static oneOf<T>(...array: T[]): T {
    return array[toInt(Math.random() * array.length)]
  }

  public static element<T>(array: readonly T[], max: number = array.length): T {
    return array[toInt(Math.random() * max)]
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
