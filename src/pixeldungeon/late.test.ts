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
import '@/pixeldungeon/registry'
import { late, boundLateNames } from '@/pixeldungeon/late'

/**
 * `late.X` throws if X's module was never evaluated. Most late-bound classes
 * are imported somewhere at runtime and so load anyway, but a few are only
 * ever reached through `late` -- GameScene pools FloatingText and Ripple, for
 * instance, and nothing imports either. Those load only because
 * `registry.ts` imports them, and forgetting that line is invisible until the
 * game asks for one on screen.
 */
describe('the late bindings', () => {
  it('are all reachable once the registry has loaded', () => {
    const unbound: string[] = []

    for (const name of Object.keys(late)) {
      try {
        // Reading the getter is what throws when the module never loaded.
        void (late as unknown as Record<string, unknown>)[name]
      } catch {
        unbound.push(name)
      }
    }

    expect(unbound).toEqual([])
  })

  it('has a real list to check, so the test above can bite', () => {
    // A guard on the guard: if `late` ever stopped exposing its names, the
    // loop would pass vacuously.
    expect(Object.keys(late).length).toBeGreaterThan(50)
    expect(boundLateNames().length).toBeGreaterThan(50)
  })
})
