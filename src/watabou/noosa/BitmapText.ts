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

import { getPixel, pixelsOf } from '@/java/bitmap'
import { RectF } from '@/java/RectF'
import { Matrix } from '@/watabou/gl/Matrix'
import { Quad } from '@/watabou/gl/Quad'
import type { Bitmap } from '@/watabou/gl/Texture'
import type { SmartTexture } from '@/watabou/gltextures/SmartTexture'
import { NoosaScript } from './NoosaScript'
import { TextureFilm, type FrameKey } from './TextureFilm'
import { Visual } from './Visual'

/**
 * A bitmap font: a TextureFilm keyed by character.
 *
 * `splitBy` finds glyph boundaries by scanning the source image for columns
 * painted entirely in a marker colour, which is how the game's variable-width
 * fonts are authored. That needs CPU-side pixels — see `@/java/bitmap`.
 */
export class Font extends TextureFilm {
  public static readonly LATIN_UPPER = ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ'

  public static readonly LATIN_FULL =
    ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~\u007f'

  public texture: SmartTexture

  public tracking = 0
  public baseLine = 0

  public autoUppercase = false

  public lineHeight = 0

  protected constructor(tx: SmartTexture) {
    super(tx.width, tx.height)
    this.texture = tx
  }

  /** Upstream `Font( SmartTexture tx, int width, int height, String chars )` — a uniform grid. */
  public static uniform(tx: SmartTexture, width: number, height: number, chars: string): Font {
    const font = new Font(tx)

    font.autoUppercase = chars === Font.LATIN_UPPER

    const length = chars.length

    const uw = width / tx.width
    const vh = height / tx.height

    let left = 0
    let top = 0
    let bottom = vh

    for (let i = 0; i < length; i++) {
      const right = left + uw
      font.add(chars.charAt(i), new RectF(left, top, right, bottom))
      left = right
      if (left >= 1) {
        left = 0
        top = bottom
        bottom += vh
      }
    }

    font.lineHeight = font.baseLine = height
    return font
  }

  protected splitBy(bitmap: Bitmap, height: number, color: number, chars: string): void {
    this.autoUppercase = chars === Font.LATIN_UPPER
    const length = chars.length

    const pixels = pixelsOf(bitmap)
    const width = bitmap.width
    const vHeight = height / bitmap.height

    // Leading run of marker-coloured columns measures the space glyph.
    let pos = 0
    spaceMeasuring: for (; pos < width; pos++) {
      for (let j = 0; j < height; j++) {
        if (getPixel(pixels, pos, j) !== color) {
          break spaceMeasuring
        }
      }
    }
    this.add(' ', new RectF(0, 0, pos / width, vHeight))

    for (let i = 0; i < length; i++) {
      const ch = chars.charAt(i)
      if (ch === ' ') {
        continue
      }

      let found: boolean
      let separator = pos

      do {
        if (++separator >= width) {
          break
        }
        found = true
        for (let j = 0; j < height; j++) {
          if (getPixel(pixels, separator, j) !== color) {
            found = false
            break
          }
        }
      } while (!found)

      this.add(ch, new RectF(pos / width, 0, separator / width, vHeight))
      pos = separator + 1
    }

    const first = this.frames.get(chars.charAt(0))
    if (first !== undefined) {
      this.lineHeight = this.baseLine = this.height(first)
    }
  }

  public static colorMarked(
    tx: SmartTexture,
    bmp: Bitmap,
    height: number,
    color: number,
    chars: string,
  ): Font {
    const font = new Font(tx)
    font.splitBy(bmp, height, color, chars)
    return font
  }

  /**
   * Web addition (PORTING.md, "Languages"): text with letters the fonts lack
   * (they hold ASCII), folded to ones they have -- accents dropped (é to e, º to o),
   * ligatures spelt out (ß to ss), typographic quotes and dashes made plain
   * -- so a translation stays readable. ASCII passes through untouched.
   */
  public static fold(text: string): string {
    if (/^[\x00-\x7f]*$/.test(text)) {
      return text
    }
    let out = ''
    for (const ch of text.normalize('NFKD')) {
      if (/\p{M}/u.test(ch)) {
        continue
      }
      out += FOLDS[ch] ?? ch
    }
    return out
  }

  /** The first character of `text` no font can draw, even folded; null if none. */
  public static undrawable(text: string): string | null {
    for (const ch of Font.fold(text)) {
      if (ch !== '\n' && !Font.LATIN_FULL.includes(ch)) {
        return ch
      }
    }
    return null
  }

  public override get(id: FrameKey): RectF | undefined {
    if (this.autoUppercase && typeof id === 'string') {
      return super.get(id.toUpperCase())
    }
    return super.get(id)
  }
}

/** Letters with no ASCII base to fall back on, and what stands for them. */
const FOLDS: Readonly<Record<string, string>> = {
  ß: 'ss',
  æ: 'ae',
  Æ: 'AE',
  œ: 'oe',
  Œ: 'OE',
  ø: 'o',
  Ø: 'O',
  đ: 'd',
  Đ: 'D',
  ł: 'l',
  Ł: 'L',
  þ: 'th',
  Þ: 'Th',
  ð: 'd',
  Ð: 'D',
  ı: 'i',
  '\u2018': "'",
  '\u2019': "'",
  '\u201a': ',',
  '\u201c': '"',
  '\u201d': '"',
  '\u201e': '"',
  '«': '"',
  '»': '"',
  '\u2013': '-',
  '\u2014': '-',
  '\u2026': '...',
  '¡': '!',
  '¿': '?',
  '\u00a0': ' ',
  '°': 'o',
  '€': 'E',
}

/** A run of glyphs drawn as one quad set. */
export class BitmapText extends Visual {
  protected text: string
  protected font: Font | null

  protected vertices = new Float32Array(16)
  protected quads: Float32Array = new Float32Array(0)

  public realLength = 0

  protected dirty = true

  constructor(text = '', font: Font | null = null) {
    super(0, 0, 0, 0)

    this.text = Font.fold(text)
    this.font = font
  }

  public override destroy(): void {
    this.text = ''
    this.font = null
    super.destroy()
  }

  protected override updateMatrix(): void {
    // "origin" field is ignored
    const matrix = this.matrix
    Matrix.setIdentity(matrix)
    Matrix.translate(matrix, this.x, this.y)
    Matrix.scale(matrix, this.scale.x, this.scale.y)
    Matrix.rotate(matrix, this.angle)
  }

  public override draw(): void {
    super.draw()

    const font = this.font
    if (font === null) {
      return
    }

    const script = NoosaScript.get()

    font.texture.bind()

    if (this.dirty) {
      this.updateVertices()
    }

    script.setCamera(this.getCamera())

    script.uModel.valueM4(this.matrix)
    script.lighting(this.rm, this.gm, this.bm, this.am, this.ra, this.ga, this.ba, this.aa)
    script.drawQuadSet(this.quads, this.realLength)
  }

  protected updateVertices(): void {
    const font = this.font
    if (font === null) {
      return
    }

    this.width = 0
    this.height = 0

    this.quads = Quad.createSet(this.text.length)
    this.realLength = 0

    const vertices = this.vertices
    let offset = 0

    const length = this.text.length
    for (let i = 0; i < length; i++) {
      const rect = font.get(this.text.charAt(i))
      if (rect === undefined) {
        continue
      }

      const w = font.width(rect)
      const h = font.height(rect)

      vertices[0] = this.width
      vertices[1] = 0

      vertices[2] = rect.left
      vertices[3] = rect.top

      vertices[4] = this.width + w
      vertices[5] = 0

      vertices[6] = rect.right
      vertices[7] = rect.top

      vertices[8] = this.width + w
      vertices[9] = h

      vertices[10] = rect.right
      vertices[11] = rect.bottom

      vertices[12] = this.width
      vertices[13] = h

      vertices[14] = rect.left
      vertices[15] = rect.bottom

      this.quads.set(vertices, offset)
      offset += 16
      this.realLength++

      this.width += w + font.tracking
      if (h > this.height) {
        this.height = h
      }
    }

    if (length > 0) {
      this.width -= font.tracking
    }

    this.dirty = false
  }

  public measure(): void {
    const font = this.font
    if (font === null) {
      return
    }

    this.width = 0
    this.height = 0

    const length = this.text.length
    for (let i = 0; i < length; i++) {
      const rect = font.get(this.text.charAt(i))
      if (rect === undefined) {
        continue
      }

      this.width += font.width(rect) + font.tracking
      const h = font.height(rect)
      if (h > this.height) {
        this.height = h
      }
    }

    if (length > 0) {
      this.width -= font.tracking
    }
  }

  public baseLine(): number {
    return (this.font?.baseLine ?? 0) * this.scale.y
  }

  public getFont(): Font | null {
    return this.font
  }

  public setFont(value: Font): void {
    this.font = value
  }

  public getText(): string {
    return this.text
  }

  public setText(str: string): void {
    this.text = Font.fold(str)
    this.dirty = true
  }
}
