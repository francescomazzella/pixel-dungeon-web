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

import { describe, expect, it } from 'vitest'
import { Keys } from './Keys'
import { Wheel } from './Wheel'

const plain = { ctrlKey: false, metaKey: false, altKey: false }

describe('Keys', () => {
  it("keeps upstream's BACK and MENU, and maps the rest of the keyboard onto Android codes", () => {
    expect(Keys.codeOf('Escape')).toBe(Keys.BACK)
    expect(Keys.codeOf('ContextMenu')).toBe(Keys.MENU)
    expect(Keys.codeOf('ArrowUp')).toBe(19)
    expect(Keys.codeOf('ArrowRight')).toBe(22)
    expect(Keys.codeOf('ArrowDown')).toBe(20)
    expect(Keys.codeOf('ArrowLeft')).toBe(21)
    expect(Keys.codeOf('Space')).toBe(62)
    expect(Keys.codeOf('Enter')).toBe(66)
    expect(Keys.codeOf('NumpadEnter')).toBe(66)
    expect(Keys.codeOf('Digit1')).toBe(8)
    expect(Keys.codeOf('Numpad7')).toBe(151)
    expect(Keys.codeOf('KeyA')).toBe(29)
    expect(Keys.codeOf('KeyZ')).toBe(54)
    expect(Keys.codeOf('F5')).toBeNull()
    expect(Keys.codeOf('ShiftLeft')).toBeNull()
  })

  it('leaves a key held with Ctrl, Cmd or Alt to the browser', () => {
    expect(Keys.fromEvent({ code: 'KeyS', ...plain })).toBe(Keys.LETTER_A + 18)
    expect(Keys.fromEvent({ code: 'KeyS', ...plain, ctrlKey: true })).toBeNull()
    expect(Keys.fromEvent({ code: 'KeyS', ...plain, metaKey: true })).toBeNull()
    expect(Keys.fromEvent({ code: 'KeyR', ...plain, altKey: true })).toBeNull()
  })
})

describe('Wheel', () => {
  it("tells a mouse wheel's notches from a trackpad's stream of small deltas", () => {
    expect(Wheel.isNotched(0, 100)).toBe(true)
    expect(Wheel.isNotched(0, -120)).toBe(true)
    expect(Wheel.isNotched(1, 3)).toBe(true)
    expect(Wheel.isNotched(0, 4)).toBe(false)
    expect(Wheel.isNotched(0, 52.5)).toBe(false)
    // A notch at a devicePixelRatio of 1.6, as Chrome reports it.
    expect(Wheel.isNotched(0, 99.99999850988391)).toBe(true)
  })
})
