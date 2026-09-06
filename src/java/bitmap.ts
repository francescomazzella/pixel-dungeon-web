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

/**
 * `Bitmap.getPixel` for the web.
 *
 * Android bitmaps are readable pixel arrays; an `ImageBitmap` is opaque, so
 * reading it back means drawing it to a canvas once and caching the ImageData.
 * Two places need this: `BitmapText.Font.splitBy`, which finds glyph boundaries
 * by scanning for a marker colour, and `BitmaskEmitter`, which rejects particle
 * positions landing on transparent pixels.
 *
 * No upstream counterpart.
 */
const cache = new WeakMap<Bitmap, ImageData>()

export function pixelsOf(bitmap: Bitmap): ImageData {
  const cached = cache.get(bitmap)
  if (cached !== undefined) {
    return cached
  }

  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height

  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (ctx === null) {
    throw new Error('Failed to create a 2D context to read bitmap pixels')
  }
  ctx.drawImage(bitmap as CanvasImageSource, 0, 0)

  const data = ctx.getImageData(0, 0, bitmap.width, bitmap.height)
  cache.set(bitmap, data)
  return data
}

/** Java's `Bitmap.getPixel`: a packed ARGB int. */
export function getPixel(pixels: ImageData, x: number, y: number): number {
  const i = (y * pixels.width + x) * 4
  const d = pixels.data
  return ((d[i + 3] << 24) | (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]) >>> 0
}

/**
 * Builds a Bitmap from packed ARGB ints, the format Android's
 * `Bitmap.setPixel` / `createBitmap` take.
 */
export function bitmapFromARGB(width: number, height: number, colors: ArrayLike<number>): Bitmap {
  const rgba = new Uint8ClampedArray(width * height * 4)
  for (let i = 0; i < width * height; i++) {
    const c = colors[i]
    rgba[i * 4] = (c >> 16) & 0xff
    rgba[i * 4 + 1] = (c >> 8) & 0xff
    rgba[i * 4 + 2] = c & 0xff
    rgba[i * 4 + 3] = (c >>> 24) & 0xff
  }

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height

  const ctx = canvas.getContext('2d')
  if (ctx === null) {
    throw new Error('Failed to create a 2D context to build a bitmap')
  }
  ctx.putImageData(new ImageData(rgba, width, height), 0, 0)

  return canvas
}
