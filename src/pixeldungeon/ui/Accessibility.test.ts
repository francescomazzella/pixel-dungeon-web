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
import { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import type { Font } from '@/watabou/noosa/BitmapText'
import { Accessibility } from './Accessibility'

let store: Map<string, string>

beforeEach(() => {
  store = new Map()
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
    },
  })
  Accessibility.resetForTests()
})

afterEach(() => {
  vi.unstubAllGlobals()
  Accessibility.resetForTests()
})

/** sRGB 0xRRGGBB as seen with a dichromacy (Viénot, Brettel and Mollon 1999), in 0-1 sRGB. */
function simulate(rgb: number, kind: 'protan' | 'deutan'): [number, number, number] {
  const lin = (c: number): number => {
    const v = c / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }
  const r = lin((rgb >> 16) & 255)
  const g = lin((rgb >> 8) & 255)
  const b = lin(rgb & 255)
  const m =
    kind === 'protan'
      ? [0.11238, 0.88762, 0, 0.11238, 0.88762, 0, 0.00401, -0.00401, 1]
      : [0.29275, 0.70725, 0, 0.29275, 0.70725, 0, -0.02234, 0.02234, 1]
  const out = [
    m[0]! * r + m[1]! * g + m[2]! * b,
    m[3]! * r + m[4]! * g + m[5]! * b,
    m[6]! * r + m[7]! * g + m[8]! * b,
  ]
  const enc = (v: number): number => {
    const c = Math.min(1, Math.max(0, v))
    return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055
  }
  return out.map(enc) as [number, number, number]
}

function apart(a: number, b: number, kind: 'protan' | 'deutan'): number {
  const [x, y] = [simulate(a, kind), simulate(b, kind)]
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2])
}

describe('Accessibility', () => {
  it('starts with upstream colours and log size, and keeps what is set', () => {
    expect(CharSprite.POSITIVE).toBe(0x00ff00)
    expect(Accessibility.logTextSize()).toBe(6)
    Accessibility.setColorBlind(true)
    Accessibility.setLargeText(true)
    Accessibility.resetForTests() // a new session
    expect(CharSprite.POSITIVE).toBe(0x56b4e9)
    expect(Accessibility.logTextSize()).toBe(9)
  })

  it('keeps every colour apart as protanopes and deuteranopes see it, where upstream does not', () => {
    const meaning = (): number[] => [
      CharSprite.POSITIVE,
      CharSprite.NEGATIVE,
      CharSprite.WARNING,
      CharSprite.NEUTRAL,
    ]
    const worst = (kind: 'protan' | 'deutan'): number => {
      const c = meaning()
      let least = Infinity
      for (let i = 0; i < c.length; i++) {
        for (let j = i + 1; j < c.length; j++) {
          least = Math.min(least, apart(c[i]!, c[j]!, kind))
        }
      }
      return least
    }
    const bar = (kind: 'protan' | 'deutan'): number =>
      apart(Accessibility.palette().hpBg & 0xffffff, Accessibility.palette().hpLvl & 0xffffff, kind)

    // Upstream's good (green) and of-note (yellow) all but merge for protanopes.
    expect(worst('protan')).toBeLessThan(0.1)
    Accessibility.setColorBlind(true)
    for (const kind of ['protan', 'deutan'] as const) {
      expect(worst(kind)).toBeGreaterThan(0.3)
      expect(bar(kind)).toBeGreaterThan(0.5)
    }
  })

  it('makes large log text larger at every zoom, not just another size', () => {
    // Stand-in fonts, each with the glyph height chooseFont picks it for.
    const heights = new Map<unknown, number>()
    const fonts = { font1x: 7, font15x: 10, font2x: 12, font25x: 14, font3x: 19 } as const
    const saved = Object.fromEntries(
      Object.keys(fonts).map((k) => [k, (PixelScene as unknown as Record<string, unknown>)[k]]),
    )
    for (const [name, h] of Object.entries(fonts)) {
      const font = {} as Font
      heights.set(font, h)
      ;(PixelScene as unknown as Record<string, unknown>)[name] = font
    }
    const shown = (size: number, zoom: number): number => {
      PixelScene.chooseFont(size, zoom)
      return heights.get(PixelScene.font)! * PixelScene.scale
    }
    try {
      Accessibility.setLargeText(true)
      const large = Accessibility.logTextSize()
      // Text is drawn at the default zoom, ceil(density * 2.5): 2 at the least.
      for (let zoom = 2; zoom <= 8; zoom++) {
        expect(shown(large, zoom), `zoom ${zoom}`).toBeGreaterThan(shown(6, zoom))
      }
    } finally {
      Object.assign(PixelScene, saved)
    }
  })

  it('moves text coloured before a change to the new palette, and leaves other colours be', () => {
    const before = CharSprite.NEGATIVE
    Accessibility.setColorBlind(true)
    expect(Accessibility.recolor(before)).toBe(CharSprite.NEGATIVE)
    expect(Accessibility.recolor(CharSprite.DEFAULT)).toBe(CharSprite.DEFAULT)
    Accessibility.setColorBlind(false)
    expect(Accessibility.recolor(0x56b4e9)).toBe(0x00ff00)
  })

  it('tells who listens when a setting changes, until they stop', () => {
    const f = vi.fn()
    const stop = Accessibility.onChange(f)
    Accessibility.setLargeText(true)
    stop()
    Accessibility.setLargeText(false)
    expect(f).toHaveBeenCalledTimes(1)
  })
})
