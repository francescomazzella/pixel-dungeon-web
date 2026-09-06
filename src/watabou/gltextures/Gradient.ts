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

import { bitmapFromARGB } from '@/java/bitmap'
import { SmartTexture } from './SmartTexture'
import { TextureCache } from './TextureCache'
import { Texture } from '@/watabou/gl/Texture'

/**
 * A one-pixel-tall texture of ARGB stops, sampled with LINEAR filtering so the
 * hardware interpolates between them.
 */
export class Gradient extends SmartTexture {
  /** The cache key upstream gets from `Gradient.class`. */
  public static readonly KEY = 'com.watabou.gltextures.Gradient'

  constructor(colors: number[]) {
    super(bitmapFromARGB(colors.length, 1, colors), Texture.LINEAR, Texture.CLAMP)

    // Upstream keys the cache on Gradient.class, so every gradient shares the
    // one slot and the newest replaces the last. Kept as-is.
    TextureCache.add(Gradient.KEY, this)
  }
}
