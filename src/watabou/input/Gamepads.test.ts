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

import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Gamepads, type PadState } from './Gamepads'
import { type Key, Keys } from './Keys'
import { Lockstep } from './Lockstep'

let pads: (PadState | null)[] = []
let sent: string[] = []
const listener = { onSignal: (k: Key) => sent.push((k.pressed ? '+' : '-') + Keys.nameOf(k.code)) }

function pad(pressed: number[] = [], axes: number[] = [0, 0], mapping = 'standard'): PadState {
  return { mapping, axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: pressed.includes(i) })) }
}

const toFrame = Gamepads.key

beforeEach(() => {
  Gamepads.source = () => pads
  // What a pad sends, straight to Keys: the frame's queue is Lockstep's (below).
  Gamepads.key = (code, pressed) => Keys.processKeyEvent(code, pressed)
  Keys.event.add(listener)
})

afterEach(() => {
  Keys.event.remove(listener)
  Gamepads.key = toFrame
  Lockstep.resetForTests()
  Gamepads.resetForTests()
  pads = []
  sent = []
})

describe('Gamepads', () => {
  it('sends a button going down and coming up, once each', () => {
    pads = [pad([0])]
    Gamepads.poll(0.016)
    Gamepads.poll(0.016)
    pads = [pad()]
    Gamepads.poll(0.016)
    expect(sent).toEqual(['+Pad A', '-Pad A'])
  })

  it('sends B as back and Start as the menu', () => {
    pads = [pad([1, 9])]
    Gamepads.poll(0.016)
    expect(sent).toEqual(['+Esc', '+Menu'])
  })

  it('sends the d-pad and the stick as arrows, and two at once as a diagonal', () => {
    pads = [pad([12])]
    Gamepads.poll(0.016)
    pads = [pad([12, 15])]
    Gamepads.poll(0.016)
    pads = [pad([], [-0.9, 0.1])]
    Gamepads.poll(0.016)
    pads = [pad([], [0.7, 0.7])]
    Gamepads.poll(0.016)
    pads = [pad([], [0.2, 0.2])] // inside the dead zone
    Gamepads.poll(0.016)
    expect(sent).toEqual(['+Up', '-Up', '+PgUp', '-PgUp', '+Left', '-Left', '+PgDn', '-PgDn'])
  })

  it('repeats a held direction, as a held key does', () => {
    pads = [pad([13])]
    Gamepads.poll(0)
    Gamepads.poll(Gamepads.REPEAT_DELAY - 0.01) // not yet
    Gamepads.poll(0.02) // past the delay: one
    Gamepads.poll(Gamepads.REPEAT_EVERY * 2) // two more
    expect(sent).toEqual(['+Down', '+Down', '+Down', '+Down'])
  })

  it('reads only pads in the standard mapping', () => {
    pads = [pad([0], [0, 0], ''), null]
    Gamepads.poll(0.016)
    expect(sent).toEqual([])
  })
})

describe('a pad in lockstep', () => {
  it("sends its presses to the start of the frame's input, as keys", () => {
    Gamepads.key = toFrame
    pads = [pad([0])]
    Gamepads.poll(0.016)
    expect(sent).toEqual([])
    expect(Lockstep.take()).toEqual([['k', Keys.PAD_0, 1]])
  })
})
