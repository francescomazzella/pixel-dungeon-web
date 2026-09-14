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

import { gl } from './context'

/** An image source `texImage2D` accepts — upstream's `android.graphics.Bitmap`. */
export type Bitmap = ImageBitmap | HTMLImageElement | HTMLCanvasElement | OffscreenCanvas

export class Texture {
  public static get NEAREST(): number {
    return gl.NEAREST
  }

  public static get LINEAR(): number {
    return gl.LINEAR
  }

  public static get REPEAT(): number {
    return gl.REPEAT
  }

  public static get MIRROR(): number {
    return gl.MIRRORED_REPEAT
  }

  public static get CLAMP(): number {
    return gl.CLAMP_TO_EDGE
  }

  public id: WebGLTexture

  /**
   * Android bitmaps arrive premultiplied, so upstream sets this after uploading
   * one. This port uploads straight (see `bitmap` below) and leaves the flag
   * false, which is what the game's blend mode already assumes.
   */
  public premultiplied = false

  constructor() {
    const id = gl.createTexture()
    if (id === null) {
      throw new Error('Failed to create texture')
    }
    this.id = id

    this.bind()
  }

  public static activate(index: number): void {
    gl.activeTexture(gl.TEXTURE0 + index)
  }

  public bind(): void {
    gl.bindTexture(gl.TEXTURE_2D, this.id)
  }

  public filter(minMode: number, maxMode: number): void {
    this.bind()
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, minMode)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, maxMode)
  }

  public wrap(s: number, t: number): void {
    this.bind()
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, s)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, t)
  }

  public delete(): void {
    gl.deleteTexture(this.id)
  }

  /**
   * Upstream goes through `GLUtils.texImage2D`, which uploads Android's already
   * premultiplied bitmap while the game blends with `SRC_ALPHA` — a mismatch
   * that slightly darkens edge pixels. The art is hard-edged and almost entirely
   * 0-or-255 alpha, so uploading unpremultiplied here is both correct and
   * visually identical.
   */
  public bitmap(bitmap: Bitmap): void {
    this.bind()

    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap)

    this.premultiplied = false
  }

  /** RGBA bytes, four per pixel. */
  public pixels(w: number, h: number, pixels: Uint8Array): void {
    this.bind()

    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
  }

  /**
   * Upstream `pixels( int, int, int[] )`: packed 32-bit pixels uploaded as
   * GL_RGBA through an IntBuffer.
   *
   * On Android's little-endian hardware an int `0xAARRGGBB` sits in memory as
   * the bytes BB GG RR AA, which GL reads as R=BB, G=GG, B=RR — red and blue
   * swap. Upstream relies on that: `handMade` pre-swaps bitmaps to undo it, and
   * FogOfWar passes its colours raw and so renders them swapped. Viewing the
   * ints through a Uint32Array reproduces the exact same byte order, so callers
   * see the same colours they would on a device.
   */
  public pixelsInt(w: number, h: number, pixels: ArrayLike<number>): void {
    const ints = pixels instanceof Uint32Array ? pixels : Uint32Array.from(pixels, (v) => v >>> 0)
    this.pixels(w, h, new Uint8Array(ints.buffer, ints.byteOffset, ints.byteLength))
  }

  /** A single-channel alpha texture — upstream's `pixels( int, int, byte[] )`. */
  public alphaPixels(w: number, h: number, pixels: Uint8Array): void {
    this.bind()

    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.ALPHA, w, h, 0, gl.ALPHA, gl.UNSIGNED_BYTE, pixels)
  }

  public static create(bmp: Bitmap): Texture {
    const tex = new Texture()
    tex.bitmap(bmp)
    return tex
  }

  public static createPixels(width: number, height: number, pixels: Uint8Array): Texture {
    const tex = new Texture()
    tex.pixels(width, height, pixels)
    return tex
  }

  public static createAlpha(width: number, height: number, pixels: Uint8Array): Texture {
    const tex = new Texture()
    tex.alphaPixels(width, height, pixels)
    return tex
  }
}
