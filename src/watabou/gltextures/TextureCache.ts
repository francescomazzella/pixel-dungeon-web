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

import { assetPath } from '@/java/assets'
import { bitmapFromARGB } from '@/java/bitmap'
import type { Bitmap } from '@/watabou/gl/Texture'
import { SmartTexture } from './SmartTexture'

/** Anything the game passes to `TextureCache.get` — upstream types this as `Object`. */
export type TextureSource = string | SmartTexture

/**
 * Upstream decodes assets straight out of the APK, so `get` is synchronous and
 * the whole game assumes it. Browsers cannot decode an image synchronously, so
 * `preload` fetches every asset up front and `get` then serves from that map —
 * which keeps all ~61k lines of calling code unchanged.
 *
 * A `get` for an asset that was never preloaded throws rather than returning a
 * blank texture, so a missing entry in the preload list fails loudly.
 */
export class TextureCache {
  private constructor() {}

  private static readonly all = new Map<string, SmartTexture>()
  private static readonly bitmaps = new Map<string, Bitmap>()

  /** Fetch and decode the named assets. Must complete before the game starts. */
  public static async preload(names: readonly string[]): Promise<void> {
    await Promise.all(
      names.map(async (name) => {
        if (TextureCache.bitmaps.has(name)) {
          return
        }

        const response = await fetch(assetPath(name))
        if (!response.ok) {
          throw new Error(`Failed to load asset "${name}": ${response.status} ${response.statusText}`)
        }

        await TextureCache.decode(name, await response.blob())
      }),
    )
  }

  /**
   * Decodes an image (a mod's) under `name`, as preload does a game asset.
   * Web addition (PORTING.md, "Divergences").
   */
  public static async decode(name: string, blob: Blob): Promise<void> {
    const bitmap = await createImageBitmap(blob, {
      // Pixel art: keep the source bytes exactly as authored.
      premultiplyAlpha: 'none',
      colorSpaceConversion: 'none',
    })
    TextureCache.bitmaps.set(name, bitmap)
    TextureCache.all.delete(name)
  }

  /** Whether `name` was preloaded or decoded. */
  public static hasBitmap(name: string): boolean {
    return TextureCache.bitmaps.has(name)
  }

  public static createSolid(color: number): SmartTexture {
    const key = `1x1:${color}`

    const existing = TextureCache.all.get(key)
    if (existing !== undefined) {
      return existing
    }

    const tx = new SmartTexture(bitmapFromARGB(1, 1, [color]))
    TextureCache.all.set(key, tx)

    return tx
  }

  public static createGradient(width: number, height: number, ...colors: number[]): SmartTexture {
    const key = `${width}x${height}:${colors.join(',')}`

    const existing = TextureCache.all.get(key)
    if (existing !== undefined) {
      return existing
    }

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height

    const ctx = canvas.getContext('2d')
    if (ctx === null) {
      throw new Error('Failed to create a 2D context for a gradient texture')
    }

    const gradient = ctx.createLinearGradient(0, 0, 0, height)
    for (let i = 0; i < colors.length; i++) {
      const c = colors[i]
      const a = ((c >>> 24) & 0xff) / 255
      gradient.addColorStop(
        colors.length === 1 ? 0 : i / (colors.length - 1),
        `rgba(${(c >> 16) & 0xff}, ${(c >> 8) & 0xff}, ${c & 0xff}, ${a})`,
      )
    }
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, width, height)

    const tx = new SmartTexture(canvas)
    TextureCache.all.set(key, tx)
    return tx
  }

  public static add(key: string, tx: SmartTexture): void {
    TextureCache.all.set(key, tx)
  }

  public static get(src: TextureSource): SmartTexture {
    if (src instanceof SmartTexture) {
      return src
    }

    const existing = TextureCache.all.get(src)
    if (existing !== undefined) {
      return existing
    }

    const bitmap = TextureCache.bitmaps.get(src)
    if (bitmap === undefined) {
      throw new Error(`Texture "${src}" was never preloaded — add it to the preload list`)
    }

    const tx = new SmartTexture(bitmap)
    TextureCache.all.set(src, tx)
    return tx
  }

  public static clear(): void {
    for (const txt of TextureCache.all.values()) {
      txt.delete()
    }
    TextureCache.all.clear()
  }

  public static reload(): void {
    for (const tx of TextureCache.all.values()) {
      tx.reload()
    }
  }

  public static contains(key: string): boolean {
    return TextureCache.all.has(key)
  }

  /**
   * Upstream `getBitmap( Object src )`, which decodes on demand. Here decoding
   * happened in `preload`, so this serves from that store and throws on a miss
   * rather than returning null.
   */
  public static getBitmap(src: string): Bitmap {
    const bitmap = TextureCache.bitmaps.get(src)
    if (bitmap === undefined) {
      throw new Error(`Bitmap "${src}" was never preloaded -- add it to the preload list`)
    }
    return bitmap
  }
}
