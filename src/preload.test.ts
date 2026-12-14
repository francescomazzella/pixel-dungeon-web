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

/**
 * Every texture a sprite reaches for has to be in the preload list.
 *
 * `TextureCache.get` is synchronous and throws on a miss, and a sprite is built
 * inside `GameScene.create`. So one missing entry does not degrade: it throws
 * halfway through `create`, leaving the scene with a null `fog` and `log`, and
 * every frame after that throws too. The game is wedged, and only on the levels
 * that happen to carry that mob.
 *
 * Nothing else catches this. A typecheck cannot -- the list is strings, and the
 * name resolves. The unit tests cannot -- they never build a sprite, because
 * there is no GL context. It is only visible in a browser, on the subset of
 * levels carrying the mob, which is how `statue.png` reached main.
 *
 * So this reads the sources as text and compares the two lists. No upstream
 * counterpart: Android loads a bitmap on demand, and has no preload list.
 */

const sprites = import.meta.glob('/src/pixeldungeon/sprites/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const mainSource = import.meta.glob('/src/main.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

/** The `Assets.NAME` constants named in a source file. */
function assetsNamedIn(source: string): string[] {
  return [...source.matchAll(/Assets\.([A-Z][A-Z0-9_]*)/g)].map((m) => m[1])
}

describe('texture preloading', () => {
  const preloaded = new Set(assetsNamedIn(Object.values(mainSource)[0]))

  it('reads a non-empty preload list out of main.ts', () => {
    // Guards the test itself: a rename that breaks the regex must not make
    // every assertion below pass vacuously.
    expect(preloaded.size).toBeGreaterThan(10)
    expect(preloaded.has('RAT')).toBe(true)
  })

  it('preloads every texture a sprite asks for by name', () => {
    const missing: string[] = []

    for (const [path, source] of Object.entries(sprites)) {
      if (path.endsWith('.test.ts')) {
        continue
      }
      // Two ways a sprite names its sheet: setTexture(Assets.X), and handing
      // it to the Image constructor as super(Assets.X) or new Image(Assets.X).
      // PlantSprite used the second and slipped past a setTexture-only scan --
      // the texture was missing from PRELOAD and the game threw on first use.
      const asks = /(?:setTexture\(|super\(|new Image\()Assets\.([A-Z][A-Z0-9_]*)[,)]/g
      for (const [, asset] of source.matchAll(asks)) {
        if (!preloaded.has(asset)) {
          missing.push(`${path.replace('/src/', '')} needs Assets.${asset}`)
        }
      }
    }

    expect(missing, `not in main.ts PRELOAD:\n${missing.join('\n')}`).toEqual([])
  })
})
