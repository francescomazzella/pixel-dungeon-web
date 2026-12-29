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

import { describe, expect, it } from 'vitest'
import { Random } from './Random'

const draws = (n: number) => Array.from({ length: n }, () => Random.Float())

describe('Random, seeded', () => {
  it('draws the same numbers from the same seed, and others from another', () => {
    const a = Random.withSeed(42, () => draws(20))
    const b = Random.withSeed(42, () => draws(20))
    const c = Random.withSeed(43, () => draws(20))
    expect(a).toEqual(b)
    expect(a).not.toEqual(c)
  })

  it('every method draws from the seed', () => {
    const run = () =>
      Random.withSeed(7, () => [
        Random.FloatMax(3),
        Random.FloatRange(1, 2),
        Random.Int(100),
        Random.IntBetween(5, 50),
        Random.IntRange(1, 6),
        Random.NormalIntRange(1, 20),
        Random.chances([1, 2, 3]),
        Random.index([1, 2, 3, 4]),
        Random.oneOf('a', 'b', 'c', 'd'),
        Random.element([1, 2, 3, 4, 5]),
      ])
    expect(run()).toEqual(run())
  })

  it('stacks, and leaves the unseeded source when the stack empties', () => {
    Random.pushGenerator(1)
    const outer = Random.Float()
    Random.withSeed(2, () => draws(5))
    const afterInner = Random.Float()
    Random.popGenerator()

    const replay = Random.withSeed(1, () => draws(2))
    expect([outer, afterInner]).toEqual(replay)

    // Unseeded now: two long runs are, in practice, never equal.
    expect(draws(10)).not.toEqual(draws(10))
  })

  it('pops even when what ran under the seed throws', () => {
    expect(() =>
      Random.withSeed(3, () => {
        throw new Error('boom')
      }),
    ).toThrow('boom')
    expect(draws(10)).not.toEqual(draws(10))
  })

  it('is uniform enough: ten buckets, each near a tenth', () => {
    const buckets = new Array<number>(10).fill(0)
    Random.withSeed(99, () => {
      for (let i = 0; i < 100000; i++) {
        buckets[Random.Int(10)]++
      }
    })
    for (const count of buckets) {
      expect(count).toBeGreaterThan(9500)
      expect(count).toBeLessThan(10500)
    }
  })

  it('derives distinct seeds in range for the parts of a run', () => {
    const seeds = new Set<number>()
    for (let part = -2; part <= 26; part++) {
      const s = Random.deriveSeed(12345, part)
      expect(s).toBeGreaterThanOrEqual(0)
      expect(s).toBeLessThan(Random.SEED_LIMIT)
      expect(Number.isInteger(s)).toBe(true)
      seeds.add(s)
    }
    expect(seeds.size).toBe(29)
    expect(Random.deriveSeed(12345, 1)).toBe(Random.deriveSeed(12345, 1))
    expect(Random.deriveSeed(12345, 1)).not.toBe(Random.deriveSeed(12346, 1))
  })

  it('makes fresh seeds in range', () => {
    for (let i = 0; i < 100; i++) {
      const s = Random.newSeed()
      expect(Number.isInteger(s) && s >= 0 && s < Random.SEED_LIMIT).toBe(true)
    }
  })
})
