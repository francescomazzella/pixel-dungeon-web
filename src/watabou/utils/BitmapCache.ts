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

import type { Bitmap } from '@/watabou/gl/Texture'
import { TextureCache } from '@/watabou/gltextures/TextureCache'

/**
 * A layered cache of decoded bitmaps, keyed by asset name.
 *
 * Upstream decodes from the APK on demand. Here decoding is asynchronous and
 * already done up front by `TextureCache.preload`, so this is a thin layer over
 * the same store — kept because the game reaches for it by name when building
 * bitmap fonts.
 */
export class BitmapCache {
  private constructor() {}

  private static readonly DEFAULT = '__default'

  private static readonly layers = new Map<string, Map<string, Bitmap>>()

  public static get(assetName: string, layerName: string = BitmapCache.DEFAULT): Bitmap {
    let layer = BitmapCache.layers.get(layerName)
    if (layer === undefined) {
      layer = new Map<string, Bitmap>()
      BitmapCache.layers.set(layerName, layer)
    }

    const cached = layer.get(assetName)
    if (cached !== undefined) {
      return cached
    }

    const bmp = TextureCache.getBitmap(assetName)
    layer.set(assetName, bmp)
    return bmp
  }

  public static clear(layerName?: string): void {
    if (layerName === undefined) {
      BitmapCache.layers.clear()
      return
    }
    BitmapCache.layers.delete(layerName)
  }
}
