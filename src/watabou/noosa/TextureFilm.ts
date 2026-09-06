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

import { idiv, toInt } from '@/java/lang'
import { RectF } from '@/java/RectF'
import { TextureCache, type TextureSource } from '@/watabou/gltextures/TextureCache'

/** Frame keys are ints for grid films and strings for named ones — upstream types them as `Object`. */
export type FrameKey = number | string | null

/**
 * Slices a texture into named UV rectangles: the sprite sheets' animation frames,
 * the tilesets' tiles, and the bitmap fonts' glyphs all come from one of these.
 */
export class TextureFilm {
  private static readonly FULL = new RectF(0, 0, 1, 1)

  private texWidth: number
  private texHeight: number

  protected frames = new Map<FrameKey, RectF>()

  protected constructor(texWidth: number, texHeight: number) {
    this.texWidth = texWidth
    this.texHeight = texHeight
  }

  /** Upstream `TextureFilm( Object tx )` — the whole texture as one frame. */
  public static whole(tx: TextureSource): TextureFilm {
    const texture = TextureCache.get(tx)
    const film = new TextureFilm(texture.width, texture.height)
    film.add(null, TextureFilm.FULL)
    return film
  }

  /** Upstream `TextureFilm( Object tx, int width, int height )` — a uniform grid. */
  public static grid(tx: TextureSource, width: number, height?: number): TextureFilm {
    const texture = TextureCache.get(tx)
    const film = new TextureFilm(texture.width, texture.height)

    const h = height ?? texture.height

    const uw = width / film.texWidth
    const vh = h / film.texHeight
    const cols = idiv(film.texWidth, width)
    const rows = idiv(film.texHeight, h)

    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const rect = new RectF(j * uw, i * vh, (j + 1) * uw, (i + 1) * vh)
        film.add(i * cols + j, rect)
      }
    }

    return film
  }

  /** Upstream `TextureFilm( TextureFilm atlas, Object key, int width, int height )`. */
  public static sub(atlas: TextureFilm, key: FrameKey, width: number, height: number): TextureFilm {
    const film = new TextureFilm(atlas.texWidth, atlas.texHeight)

    const patch = atlas.get(key)
    if (patch === undefined) {
      throw new Error(`TextureFilm.sub: no frame "${String(key)}" in the source atlas`)
    }

    const uw = width / film.texWidth
    const vh = height / film.texHeight
    const cols = toInt(atlas.width(patch) / width)
    const rows = toInt(atlas.height(patch) / height)

    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const rect = new RectF(j * uw, i * vh, (j + 1) * uw, (i + 1) * vh)
        rect.offset(patch.left, patch.top)
        film.add(i * cols + j, rect)
      }
    }

    return film
  }

  public add(id: FrameKey, rect: RectF): void {
    this.frames.set(id, rect)
  }

  public get(id: FrameKey): RectF | undefined {
    return this.frames.get(id)
  }

  public width(frame: RectF): number {
    return frame.width() * this.texWidth
  }

  public height(frame: RectF): number {
    return frame.height() * this.texHeight
  }
}
