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

import { describe, expect, it } from 'vitest'
import { Challenges } from '@/pixeldungeon/Challenges'

/**
 * WndChallenges draws one checkbox per NAMES entry and reads its bit out of
 * MASKS at the same index. Nothing checks that pairing at runtime, so a row
 * added to one array and not the other would silently tick the wrong
 * challenge -- "On diet" turning off armour, and no error anywhere.
 */
describe('the challenge table', () => {
  it('pairs every name with a mask', () => {
    expect(Challenges.MASKS).toHaveLength(Challenges.NAMES.length)
  })

  it('gives each challenge a bit of its own', () => {
    const bits = new Set(Challenges.MASKS)
    expect(bits.size).toBe(Challenges.MASKS.length)

    for (const mask of Challenges.MASKS) {
      // One bit set, and nothing below it: a power of two.
      expect(mask).toBeGreaterThan(0)
      expect(mask & (mask - 1)).toBe(0)
    }
  })

  it('round-trips a set of choices through one int, as the window does', () => {
    // What WndChallenges.onBackPressed builds from its ticked boxes...
    const ticked = [0, 2, 5]
    let value = 0
    for (const i of ticked) {
      value |= Challenges.MASKS[i]
    }

    // ...and what its constructor reads back out to re-tick them.
    const readBack: number[] = []
    for (let i = 0; i < Challenges.NAMES.length; i++) {
      if ((value & Challenges.MASKS[i]) !== 0) {
        readBack.push(i)
      }
    }

    expect(readBack).toEqual(ticked)
  })

  it('keeps the names in the order the masks expect', () => {
    // The pairing upstream ships; a reordering of either array breaks it.
    const pairs = Challenges.NAMES.map((name, i) => [name, Challenges.MASKS[i]])
    expect(pairs).toEqual([
      ['On diet', Challenges.NO_FOOD],
      ['Faith is my armor', Challenges.NO_ARMOR],
      ['Pharmacophobia', Challenges.NO_HEALING],
      ['Barren land', Challenges.NO_HERBALISM],
      ['Swarm intelligence', Challenges.SWARM_INTELLIGENCE],
      ['Into darkness', Challenges.DARKNESS],
      ['Forbidden runes', Challenges.NO_SCROLLS],
    ])
  })
})
