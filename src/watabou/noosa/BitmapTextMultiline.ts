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

import { INT_MAX } from '@/java/lang'
import { Quad } from '@/watabou/gl/Quad'
import { PointF } from '@/watabou/utils/PointF'
import { BitmapText, type Font } from './BitmapText'

const PARAGRAPH = /\n/
const WORD = /\s+/

/**
 * Word-wrapped text. `SymbolWriter` walks the words, tracking the current line
 * so that a word crossing `maxWidth` starts a new one; `LineSplitter` does the
 * same but emits one BitmapText per line, which the scrolling item descriptions
 * use.
 */
export class BitmapTextMultiline extends BitmapText {
  public maxWidth = INT_MAX

  protected spaceSize: number

  public nLines = 0

  /** Set by Highlighter to grey out the non-highlighted characters. */
  public mask: boolean[] | null = null

  constructor(text: string, font: Font) {
    super(text, font)
    const space = font.get(' ')
    this.spaceSize = space === undefined ? 0 : font.width(space)
  }

  protected override updateVertices(): void {
    const font = this.font
    if (font === null) {
      return
    }

    this.quads = Quad.createSet(this.text.length)
    this.realLength = 0

    let offset = 0

    // This object controls lines breaking
    const writer = new SymbolWriter(this)

    // Word size
    const metrics = new PointF()

    const paragraphs = this.text.split(PARAGRAPH)

    // Current character (used in masking)
    let pos = 0

    const vertices = this.vertices

    for (let i = 0; i < paragraphs.length; i++) {
      const words = paragraphs[i].split(WORD)

      for (let j = 0; j < words.length; j++) {
        const word = words[j]
        if (word.length === 0) {
          // This case is possible when there are
          // several spaces coming along
          continue
        }

        this.getWordMetrics(word, metrics)
        writer.addSymbol(metrics.x, metrics.y)

        const length = word.length
        let shift = 0 // Position in pixels relative to the beginning of the word

        for (let k = 0; k < length; k++) {
          const rect = font.get(word.charAt(k))
          if (rect === undefined) {
            pos++
            continue
          }

          const w = font.width(rect)
          const h = font.height(rect)

          if (this.mask === null || this.mask[pos]) {
            vertices[0] = writer.x + shift
            vertices[1] = writer.y

            vertices[2] = rect.left
            vertices[3] = rect.top

            vertices[4] = writer.x + shift + w
            vertices[5] = writer.y

            vertices[6] = rect.right
            vertices[7] = rect.top

            vertices[8] = writer.x + shift + w
            vertices[9] = writer.y + h

            vertices[10] = rect.right
            vertices[11] = rect.bottom

            vertices[12] = writer.x + shift
            vertices[13] = writer.y + h

            vertices[14] = rect.left
            vertices[15] = rect.bottom

            this.quads.set(vertices, offset)
            offset += 16
            this.realLength++
          }

          shift += w + font.tracking

          pos++
        }

        writer.addSpace(this.spaceSize)
      }

      writer.newLine(0, font.lineHeight)
    }

    this.nLines = writer.numLines()

    this.dirty = false
  }

  private getWordMetrics(word: string, metrics: PointF): void {
    const font = this.font
    if (font === null) {
      metrics.set(0, 0)
      return
    }

    let w = 0
    let h = 0

    const length = word.length
    for (let i = 0; i < length; i++) {
      const rect = font.get(word.charAt(i))
      if (rect === undefined) {
        continue
      }
      w += font.width(rect) + (w > 0 ? font.tracking : 0)
      h = Math.max(h, font.height(rect))
    }

    metrics.set(w, h)
  }

  public override measure(): void {
    const font = this.font
    if (font === null) {
      return
    }

    const writer = new SymbolWriter(this)

    const metrics = new PointF()

    const paragraphs = this.text.split(PARAGRAPH)

    for (let i = 0; i < paragraphs.length; i++) {
      const words = paragraphs[i].split(WORD)

      for (let j = 0; j < words.length; j++) {
        if (j > 0) {
          writer.addSpace(this.spaceSize)
        }
        const word = words[j]
        if (word.length === 0) {
          continue
        }

        this.getWordMetrics(word, metrics)
        writer.addSymbol(metrics.x, metrics.y)
      }

      writer.newLine(0, font.lineHeight)
    }

    this.width = writer.width
    this.height = writer.height

    this.nLines = writer.numLines()
  }

  public override baseLine(): number {
    const font = this.font
    if (font === null) {
      return 0
    }
    return (this.height - font.lineHeight + font.baseLine) * this.scale.y
  }

  /** Upstream's inner LineSplitter, which yields one BitmapText per wrapped line. */
  public split(): BitmapText[] {
    const font = this.font
    if (font === null) {
      return []
    }

    const lines: BitmapText[] = []

    let curLine = ''
    let curLineWidth = 0

    const newLine = (str: string): void => {
      const txt = new BitmapText(curLine, font)
      txt.scale.set(this.scale.x, this.scale.x)
      lines.push(txt)

      curLine = str
    }

    const append = (str: string, width: number): void => {
      curLineWidth += (curLineWidth > 0 ? font.tracking : 0) + width
      curLine += str
    }

    const metrics = new PointF()
    const paragraphs = this.text.split(PARAGRAPH)

    for (let i = 0; i < paragraphs.length; i++) {
      const words = paragraphs[i].split(WORD)

      for (let j = 0; j < words.length; j++) {
        const word = words[j]
        if (word.length === 0) {
          continue
        }

        this.getWordMetrics(word, metrics)

        if (curLineWidth > 0 && curLineWidth + font.tracking + metrics.x > this.maxWidth / this.scale.x) {
          newLine(word)
          curLineWidth = metrics.x
        } else {
          append(word, metrics.x)
        }

        if (
          curLineWidth > 0 &&
          curLineWidth + font.tracking + this.spaceSize > this.maxWidth / this.scale.x
        ) {
          newLine('')
          curLineWidth = 0
        } else {
          append(' ', this.spaceSize)
        }
      }

      newLine('')
      curLineWidth = 0
    }

    return lines
  }
}

/** Upstream's private inner class, tracking line breaks as words are added. */
class SymbolWriter {
  public width = 0
  public height = 0

  public nLines = 0

  public lineWidth = 0
  public lineHeight = 0

  public x = 0
  public y = 0

  private readonly owner: BitmapTextMultiline

  constructor(owner: BitmapTextMultiline) {
    this.owner = owner
  }

  private get tracking(): number {
    return this.owner.getFont()?.tracking ?? 0
  }

  private get limit(): number {
    return this.owner.maxWidth / this.owner.scale.x
  }

  public addSymbol(w: number, h: number): void {
    if (this.lineWidth > 0 && this.lineWidth + this.tracking + w > this.limit) {
      this.newLine(w, h)
    } else {
      this.x = this.lineWidth

      this.lineWidth += (this.lineWidth > 0 ? this.tracking : 0) + w
      if (h > this.lineHeight) {
        this.lineHeight = h
      }
    }
  }

  public addSpace(w: number): void {
    if (this.lineWidth > 0 && this.lineWidth + this.tracking + w > this.limit) {
      this.newLine(0, 0)
    } else {
      this.x = this.lineWidth
      this.lineWidth += (this.lineWidth > 0 ? this.tracking : 0) + w
    }
  }

  public newLine(w: number, h: number): void {
    this.height += this.lineHeight
    if (this.width < this.lineWidth) {
      this.width = this.lineWidth
    }

    this.lineWidth = w
    this.lineHeight = h

    this.x = 0
    this.y = this.height

    this.nLines++
  }

  public numLines(): number {
    return this.x === 0 ? this.nLines : this.nLines + 1
  }
}
