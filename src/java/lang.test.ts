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
import { format, idiv, toInt } from './lang'

describe('toInt', () => {
  it('truncates toward zero, unlike Math.floor', () => {
    expect(toInt(1.9)).toBe(1)
    expect(toInt(-1.9)).toBe(-1)
    expect(Math.floor(-1.9)).toBe(-2)
  })
})

describe('idiv', () => {
  it('matches Java int division', () => {
    expect(idiv(7, 2)).toBe(3)
    expect(idiv(-7, 2)).toBe(-3)
    expect(idiv(1023, 32)).toBe(31)
  })
})

describe('format', () => {
  it('substitutes %s and %d', () => {
    expect(format('%s deals %d damage', 'Rat', 3)).toBe('Rat deals 3 damage')
  })

  it('truncates %d like Java does for an int argument', () => {
    expect(format('%d', 3.7)).toBe('3')
  })

  it('renders %+d with an explicit sign', () => {
    expect(format('%+d', 2)).toBe('+2')
    expect(format('%+d', -2)).toBe('-2')
  })

  it('escapes %%', () => {
    expect(format('100%% done')).toBe('100% done')
  })

  it('honours precision and width', () => {
    expect(format('%.1f', 1.25)).toBe('1.3')
    expect(format('%3d', 7)).toBe('  7')
  })
})
