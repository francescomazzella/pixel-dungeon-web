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

import { beforeAll, describe, expect, it, vi } from 'vitest'
import { SmartTexture } from '@/watabou/gltextures/SmartTexture'
import { TextureCache } from '@/watabou/gltextures/TextureCache'
import { Group } from '@/watabou/noosa/Group'
import { Button } from '@/watabou/noosa/ui/Button'
import { Keys } from '@/watabou/input/Keys'
import { WindowFocus } from './WindowFocus'

// The outline is drawn with solid colour blocks: their texture needs a canvas.
beforeAll(() => {
  vi.spyOn(TextureCache, 'createSolid').mockImplementation(
    () => Object.assign(Object.create(SmartTexture.prototype), { width: 1, height: 1 }) as SmartTexture,
  )
})

class Pressable extends Button {
  public pressed_ = 0
  constructor(public readonly name: string) {
    super()
  }
  protected override onClick(): void {
    this.pressed_++
  }
}

/** A 2x2 grid of buttons, and one wide one under it. */
function grid(): { root: Group; b: Record<string, Pressable> } {
  const root = new Group()
  const b: Record<string, Pressable> = {}
  for (const [name, x, y, w] of [
    ['tl', 0, 0, 40],
    ['tr', 50, 0, 40],
    ['bl', 0, 20, 40],
    ['br', 50, 20, 40],
    ['wide', 0, 40, 90],
  ] as const) {
    const button = new Pressable(name)
    button.setRect(x, y, w, 16)
    button.update() // the hot area wakes on the first update, as in a scene
    root.add(button)
    b[name] = button
  }
  return { root, b }
}

describe('WindowFocus', () => {
  it('starts at the first button, then moves to the nearest one each way', () => {
    const { root, b } = grid()
    const focus = new WindowFocus(root, root)
    focus.move(0, 1)
    expect(focus.current()).toBe(b.tl)
    focus.move(1, 0)
    expect(focus.current()).toBe(b.tr)
    focus.move(0, 1)
    expect(focus.current()).toBe(b.br)
    focus.move(0, 1)
    expect(focus.current()).toBe(b.wide)
    expect(focus.move(0, 1)).toBe(false) // nothing below: stays
    expect(focus.current()).toBe(b.wide)
  })

  it('presses the outlined button, and skips hidden ones', () => {
    const { root, b } = grid()
    const focus = new WindowFocus(root, root)
    expect(focus.press()).toBe(false)
    b.tr.visible = false
    focus.move(1, 0)
    focus.move(1, 0)
    expect(focus.current()).not.toBe(b.tr)
    focus.press()
    expect(b.tl.pressed_ + b.br.pressed_ + b.bl.pressed_ + b.wide.pressed_).toBe(1)
  })
})

describe('Keys.nameOf', () => {
  it('names keys and pad buttons', () => {
    expect(
      [
        Keys.SPACE,
        Keys.LETTER_A + 4,
        Keys.DIGIT_0 + 1,
        Keys.NUMPAD_0 + 5,
        Keys.PAD_0,
        Keys.PAD_0 + 7,
        Keys.DPAD_UP,
      ].map((c) => Keys.nameOf(c)),
    ).toEqual(['Space', 'E', '1', 'Num 5', 'Pad A', 'Pad RT', 'Up'])
  })
})
