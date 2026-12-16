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

import { bitmapFromARGB } from '@/java/bitmap'
import { SmartTexture } from '@/watabou/gltextures/SmartTexture'
import { TextureCache } from '@/watabou/gltextures/TextureCache'
import { Image } from '@/watabou/noosa/Image'

/** The cache key upstream gets from `Halo.class`. */
const CACHE_KEY = 'com.watabou.pixeldungeon.effects.Halo'

export const RADIUS = 64

/**
 * A soft circle of light, drawn once into a cached texture and then tinted and
 * scaled by whoever needs one.
 *
 * Upstream paints it with an Android Canvas: a solid disc at three quarters of
 * the radius, and a half-transparent one at the full radius over it. There is
 * no Canvas here, so the two discs are rasterised by hand into the same ARGB
 * buffer -- the result is the same two-step falloff.
 */
function haloBitmap(): ReturnType<typeof bitmapFromARGB> {
  const size = RADIUS * 2
  const pixels = new Array<number>(size * size).fill(0)

  const inner = RADIUS * 0.75
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - RADIUS
      const dy = y - RADIUS
      const d = Math.sqrt(dx * dx + dy * dy)

      if (d <= inner) {
        pixels[y * size + x] = 0xffffffff
      } else if (d <= RADIUS) {
        pixels[y * size + x] = 0x88ffffff
      }
    }
  }

  return bitmapFromARGB(size, size, pixels)
}

export class Halo extends Image {
  protected radius = RADIUS
  // Visual already has a brightness() method and a point() accessor, so the
  // field and the two-argument placement take longer names.
  protected haloBrightness = 1

  constructor(radius?: number, color?: number, brightness?: number) {
    super()

    if (!TextureCache.contains(CACHE_KEY)) {
      TextureCache.add(CACHE_KEY, new SmartTexture(haloBitmap()))
    }
    this.setTexture(CACHE_KEY)
    this.origin.set(RADIUS, RADIUS)

    // Upstream's second constructor delegates to the first, then tints.
    if (radius !== undefined && color !== undefined && brightness !== undefined) {
      this.hardlightColor(color)
      this.haloBrightness = brightness
      this.setAlpha(brightness)
      this.setRadius(radius)
    }
  }

  /** Centres the halo on a point rather than placing its top-left corner. */
  public pointAt(x: number, y: number): Halo {
    this.x = x - RADIUS
    this.y = y - RADIUS
    return this
  }

  /** Upstream's `radius( float )`; the field keeps the plain name. */
  public setRadius(value: number): void {
    this.radius = value
    this.scale.set(value / RADIUS, value / RADIUS)
  }
}
