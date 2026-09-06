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
import { Highlighter } from './Highlighter'

/** The positions the mask marks, as characters of the stripped text. */
function highlighted(h: Highlighter): string {
  const stripped = h.text.replace(/[ \n]/g, '')
  return [...stripped].filter((_, i) => h.mask[i]).join('')
}

describe('Highlighter', () => {
  it('strips the underscores out of the text', () => {
    expect(new Highlighter('Hello _world_').text).toBe('Hello world')
  })

  it('marks the underscored run, indexed without spaces or underscores', () => {
    const h = new Highlighter('Hello _world_')
    expect(highlighted(h)).toBe('world')
    expect(h.isHighlighted()).toBe(true)
  })

  it('handles several runs, and offsets later ones correctly', () => {
    const h = new Highlighter('a _bc_ d _ef_ g')
    expect(h.text).toBe('a bc d ef g')
    expect(highlighted(h)).toBe('bcef')
  })

  it('counts across whitespace inside a highlighted run', () => {
    const h = new Highlighter('take the _rusty sword_ now')
    expect(h.text).toBe('take the rusty sword now')
    // Whitespace is not counted, so the run is contiguous in the mask.
    expect(highlighted(h)).toBe('rustysword')
  })

  it('reports nothing highlighted when there are no underscores', () => {
    const h = new Highlighter('plain text')
    expect(h.text).toBe('plain text')
    expect(h.isHighlighted()).toBe(false)
    expect(highlighted(h)).toBe('')
  })

  it('inverts the mask', () => {
    const h = new Highlighter('_ab_c')
    expect(h.inverted().slice(0, 3)).toEqual([false, false, true])
  })

  it('terminates on an empty highlight', () => {
    const h = new Highlighter('a__b')
    expect(h.text).toBe('ab')
    expect(h.isHighlighted()).toBe(false)
  })
})
