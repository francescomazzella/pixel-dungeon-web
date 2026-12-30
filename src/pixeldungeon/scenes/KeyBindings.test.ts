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

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Keys } from '@/watabou/input/Keys'
import { ACTIONS, DEFAULT_KEYS, KeyBindings } from './KeyBindings'

const letter = (c: string): number => Keys.LETTER_A + (c.charCodeAt(0) - 65)
let store: Map<string, string>

beforeEach(() => {
  store = new Map()
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
    },
  })
  KeyBindings.resetForTests()
})

afterEach(() => {
  vi.unstubAllGlobals()
  KeyBindings.resetForTests()
})

describe('KeyBindings, as the player sets them', () => {
  it('start at the defaults, no key on two actions', () => {
    const seen = new Set<number>()
    for (const id of ACTIONS) {
      for (const code of DEFAULT_KEYS[id]) {
        expect(seen.has(code)).toBe(false)
        seen.add(code)
      }
    }
    expect(KeyBindings.actionOf(Keys.PAD_0 + 7)).toEqual({ kind: 'explore' })
  })

  it('bind a key to an action, taking it off the one it was on, and keep it', () => {
    expect(KeyBindings.bind('explore', letter('S'))).toBe('search')
    expect(KeyBindings.actionOf(letter('S'))).toEqual({ kind: 'explore' })
    expect(KeyBindings.actionOf(letter('E'))).toEqual({ kind: 'explore' })
    expect(KeyBindings.keys().search).not.toContain(letter('S'))

    KeyBindings.resetForTests() // a new session reads what was stored
    expect(KeyBindings.actionOf(letter('S'))).toEqual({ kind: 'explore' })
  })

  it('clear an action, and go back to the defaults', () => {
    KeyBindings.clear('wait')
    expect(KeyBindings.actionOf(Keys.SPACE)).toBeNull()
    KeyBindings.reset()
    expect(KeyBindings.actionOf(Keys.SPACE)).toEqual({ kind: 'wait' })
  })

  it('never take Esc or the menu key', () => {
    expect(KeyBindings.bind('wait', Keys.BACK)).toBeNull()
    expect(KeyBindings.actionOf(Keys.BACK)).toBeNull()
  })

  it('shrug off a stored map that is broken, or names what it may not', () => {
    store.set('pd.keymap', '{not json')
    expect(KeyBindings.actionOf(Keys.SPACE)).toEqual({ kind: 'wait' })
    KeyBindings.resetForTests()
    store.set('pd.keymap', JSON.stringify({ wait: [Keys.BACK], search: 'S', rest: [letter('Q')] }))
    expect(KeyBindings.actionOf(Keys.SPACE)).toEqual({ kind: 'wait' }) // the bad wait is ignored
    expect(KeyBindings.actionOf(letter('S'))).toEqual({ kind: 'search' })
    expect(KeyBindings.actionOf(letter('Q'))).toEqual({ kind: 'rest' })
  })
})
