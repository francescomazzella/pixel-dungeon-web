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

import { afterEach, describe, expect, it } from 'vitest'
import { Random } from '@/watabou/utils/Random'
import { VisualRandom } from '@/watabou/utils/VisualRandom'
import { ColorMath } from '@/watabou/utils/misc'
import { Lockstep, type InputEvent } from './Lockstep'

afterEach(() => {
  Lockstep.resetForTests()
  Random.restorePlay(null)
})

describe('input in lockstep', () => {
  it('waits for the start of a frame, in order', () => {
    Lockstep.push(['d', 1, 10, 10])
    Lockstep.push(['k', 66, 1])
    expect(Lockstep.take()).toEqual([
      ['d', 1, 10, 10],
      ['k', 66, 1],
    ])
    expect(Lockstep.take()).toEqual([])
  })

  it("takes a pointer's moves within a frame as its last, but not across a lift", () => {
    const q: InputEvent[] = [
      ['d', 1, 0, 0],
      ['m', 1, 1, 1],
      ['m', 2, 5, 5],
      ['m', 1, 2, 2],
      ['m', 1, 3, 3],
      ['u', 1],
      ['d', 1, 9, 9],
      ['m', 1, 8, 8],
    ]
    q.forEach((e) => Lockstep.push(e))
    expect(Lockstep.take()).toEqual([
      ['d', 1, 0, 0],
      ['m', 2, 5, 5],
      ['m', 1, 3, 3],
      ['u', 1],
      ['d', 1, 9, 9],
      ['m', 1, 8, 8],
    ])
  })

  it("plays a recording's events while a replay plays, and drops the page's", () => {
    const seen: [number, InputEvent][] = []
    Lockstep.recorder = (frame, e) => seen.push([frame, e])
    Lockstep.replaying = true
    Lockstep.source = (frame) => (frame === 3 ? [['k', 62, 1]] : [])
    Lockstep.push(['k', 66, 1])
    Lockstep.frame = 3
    const events = Lockstep.eventsNow()
    expect(events).toEqual([['k', 62, 1]])
    events.forEach((e) => Lockstep.apply(e, () => {}))
    expect(seen).toEqual([[3, ['k', 62, 1]]])
    Lockstep.replaying = false
    expect(Lockstep.take()).toEqual([])
  })
})

describe("the run's own random stream", () => {
  const draws = (n: number): number[] => Array.from({ length: n }, () => Random.Int(1000))

  it('plays the same from the same seed, and carries on from a saved state', () => {
    Random.startPlay(42)
    const first = draws(5)
    const saved = Random.playState()!
    const more = draws(5)
    Random.startPlay(42)
    expect(draws(5)).toEqual(first)
    Random.restorePlay(saved)
    expect(draws(5)).toEqual(more)
    Random.startPlay(43)
    expect(draws(5)).not.toEqual(first)
  })

  it('lies beneath a pushed seed, which draws as before', () => {
    Random.startPlay(42)
    const inFloor = Random.withSeed(7, () => draws(3))
    expect(Random.withSeed(7, () => draws(3))).toEqual(inFloor)
    Random.startPlay(42)
    const plain = draws(3)
    Random.startPlay(42)
    Random.withSeed(7, () => draws(10))
    expect(draws(3)).toEqual(plain)
  })

  it('is not drawn from by what is only seen', () => {
    Random.startPlay(42)
    const plain = draws(3)
    Random.startPlay(42)
    for (let i = 0; i < 100; i++) {
      VisualRandom.Float()
      VisualRandom.IntRange(1, 6)
      ColorMath.random(0x000000, 0xffffff)
    }
    expect(draws(3)).toEqual(plain)
  })
})
