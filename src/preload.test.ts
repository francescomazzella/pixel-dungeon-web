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

const sprites = import.meta.glob('/src/pixeldungeon/**/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const assetsSource = import.meta.glob('/src/pixeldungeon/Assets.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const pixelSceneSource = import.meta.glob('/src/pixeldungeon/scenes/PixelScene.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const mainSource = import.meta.glob('/src/main.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

/**
 * The `Assets.NAME` constants whose value is an image file.
 *
 * Keying on the extension rather than on the shape of the call is deliberate:
 * a texture reaches a sprite through `setTexture`, an `Image` constructor, a
 * `SkinnedBlock`, a `NinePatch` and more, and a scan that enumerated those
 * call shapes missed `Archs` handing `ARCS_BG` to a SkinnedBlock. What a
 * module needs preloaded is decided by the asset being an image, not by how
 * it is handed over.
 */
function imageAssets(): Set<string> {
  const source = Object.values(assetsSource)[0]
  const names = new Set<string>()
  for (const [, name, file] of source.matchAll(/readonly ([A-Z][A-Z0-9_]*) = '([^']+)'/g)) {
    if (file.endsWith('.png')) {
      names.add(name)
    }
  }
  return names
}

/** The `Assets.NAME` constants named in a source file. */
function assetsNamedIn(source: string): string[] {
  return [...source.matchAll(/Assets\.([A-Z][A-Z0-9_]*)/g)].map((m) => m[1])
}

/**
 * PRELOAD ends with `...GameScene.ASSETS`, which is `[...PixelScene.FONT_ASSETS]`.
 * A scan that only reads literal `Assets.X` out of main.ts cannot see through
 * that spread, and reported the five fonts as missing when they are preloaded.
 * So the fonts are read from where they are actually listed.
 */
function fontAssets(): string[] {
  const source = Object.values(pixelSceneSource)[0]
  const block = /FONT_ASSETS: readonly string\[\] = \[([^\]]*)\]/.exec(source)
  return block === null ? [] : assetsNamedIn(block[1])
}

describe('texture preloading', () => {
  const preloaded = new Set([...assetsNamedIn(Object.values(mainSource)[0]), ...fontAssets()])

  it('reads a non-empty preload list out of main.ts', () => {
    // Guards the test itself: a rename that breaks the regex must not make
    // every assertion below pass vacuously.
    expect(preloaded.size).toBeGreaterThan(10)
    expect(preloaded.has('RAT')).toBe(true)
  })

  it('preloads every image asset any module names', () => {
    const images = imageAssets()
    const missing: string[] = []

    for (const [path, source] of Object.entries(sprites)) {
      if (path.endsWith('.test.ts') || path.endsWith('/Assets.ts')) {
        continue
      }
      for (const asset of new Set(assetsNamedIn(source))) {
        if (images.has(asset) && !preloaded.has(asset)) {
          missing.push(`${path.replace('/src/', '')} needs Assets.${asset}`)
        }
      }
    }

    expect(missing, `not in main.ts PRELOAD:\n${missing.join('\n')}`).toEqual([])
  })

  it('finds a real list of image assets, so the scan above can bite', () => {
    const images = imageAssets()
    expect(images.size).toBeGreaterThan(20)
    expect(images.has('ARCS_BG')).toBe(true)
    expect(images.has('BANNERS')).toBe(true)
    // Sounds must not be in it -- they are not preloaded as textures.
    expect(images.has('SND_CLICK')).toBe(false)
    expect(images.has('THEME')).toBe(false)
  })

  it('reads the fonts out of FONT_ASSETS, since PRELOAD only spreads them in', () => {
    // If this list ever stops resolving, the fonts would look preloaded when
    // they are not -- or, worse, the scan above would go quiet about them.
    expect(fontAssets()).toContain('FONTS1X')
    expect(fontAssets()).toHaveLength(5)
  })
})
