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

import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import '@/pixeldungeon/registry'
import { forName, registeredNames } from '@/java/registry'
import { TextureCache } from '@/watabou/gltextures/TextureCache'
import { SmartTexture } from '@/watabou/gltextures/SmartTexture'
import { Animation } from '@/watabou/noosa/MovieClip'
import { CharSprite } from '@/pixeldungeon/sprites/CharSprite'

/**
 * Every mob sprite as built: its texture and each animation's rate, loop and
 * frames -- frozen from the code as ported, so moving the frames into data
 * (content/) can be held to it. Textures are stand-ins the size of the real
 * pictures, read from their PNG headers: headless tests have no GL.
 */

const textures = new Map<string, SmartTexture>()

function fakeTexture(name: string): SmartTexture {
  let tx = textures.get(name)
  if (tx === undefined) {
    const png = readFileSync(`public/assets/${name}`)
    tx = Object.assign(Object.create(SmartTexture.prototype) as SmartTexture, {
      width: png.readUInt32BE(16),
      height: png.readUInt32BE(20),
      name,
    })
    textures.set(name, tx)
  }
  return tx
}

function describeAnim(a: Animation): unknown {
  return {
    fps: Math.round(1 / a.delay),
    looped: a.looped,
    frames: a.frames.map((f) => [f.left, f.top, f.right, f.bottom].map((n) => Math.round(n * 1e6) / 1e6)),
  }
}

describe('every mob sprite, as ported', () => {
  it('matches the snapshot', async () => {
    vi.spyOn(TextureCache, 'get').mockImplementation(((src: unknown) =>
      typeof src === 'string' ? fakeTexture(src) : src) as never)
    const all: Record<string, unknown> = {}
    for (const name of registeredNames().sort()) {
      if (!name.startsWith('com.watabou.pixeldungeon.sprites.')) continue
      const ctor = forName(name)
      if (ctor === undefined) continue
      let sprite: unknown
      try {
        sprite = new ctor()
      } catch (e) {
        all[name] = 'throws ' + (e as Error).message
        continue
      }
      if (!(sprite instanceof CharSprite)) continue
      const rec: Record<string, unknown> = {
        texture: (sprite.texture as unknown as { name?: string } | null)?.name ?? null,
        size: [sprite.width, sprite.height],
      }
      for (const [key, value] of Object.entries(sprite as object).sort()) {
        if (value instanceof Animation) rec[key] = describeAnim(value)
      }
      all[name.replace('com.watabou.pixeldungeon.', '')] = rec
    }
    expect(Object.keys(all).length).toBeGreaterThan(40)
    await expect(JSON.stringify(all, null, 2) + '\n').toMatchFileSnapshot('./sprites.snapshot.json')
  })
})
