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

import { describe, expect, it } from 'vitest'
import { BArray } from './BArray'
import { Utils } from './Utils'

describe('Utils.indefinite', () => {
  it('picks the article from the first letter', () => {
    expect(Utils.indefinite('sword')).toBe('a sword')
    expect(Utils.indefinite('apple')).toBe('an apple')
  })

  it('is case-insensitive about the vowel', () => {
    expect(Utils.indefinite('Ankh')).toBe('an Ankh')
  })

  it('treats every vowel in VOWELS the same, y excluded', () => {
    for (const word of ['axe', 'orb', 'elixir', 'ichor', 'urn']) {
      expect(Utils.indefinite(word)).toBe(`an ${word}`)
    }
    expect(Utils.indefinite('yarn')).toBe('a yarn')
  })

  it('degrades to a bare article on an empty string', () => {
    expect(Utils.indefinite('')).toBe('a')
  })
})

describe('Utils.capitalize', () => {
  it('raises the first character only', () => {
    expect(Utils.capitalize('scroll of magic mapping')).toBe('Scroll of magic mapping')
  })
})

describe('BArray', () => {
  it('allocates a result array when passed null', () => {
    const out = BArray.and([true, false], [true, true], null)
    expect(out).toEqual([true, false])
  })

  it('fills the caller-supplied array in place, without allocating', () => {
    const reused = [false, false]
    const out = BArray.or([true, false], [false, false], reused)
    expect(out).toBe(reused)
    expect(reused).toEqual([true, false])
  })

  it('tests membership with isOneOf / isNotOneOf', () => {
    const terrain = [1, 2, 3, 4]
    expect(BArray.isOneOf(terrain, null, 2, 4)).toEqual([false, true, false, true])
    expect(BArray.isNotOneOf(terrain, null, 2, 4)).toEqual([true, false, true, false])
  })

  it('tests equality with is / isNot', () => {
    const terrain = [1, 2, 1]
    expect(BArray.is(terrain, null, 1)).toEqual([true, false, true])
    expect(BArray.isNot(terrain, null, 1)).toEqual([false, true, false])
  })

  it('negates', () => {
    expect(BArray.not([true, false], null)).toEqual([false, true])
  })
})
