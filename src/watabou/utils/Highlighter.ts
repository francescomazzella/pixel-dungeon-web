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

/**
 * Splits `_underscored_` runs out of a string into a boolean mask.
 *
 * The mask is indexed by position in the text with **both** the underscores and
 * all whitespace removed, which is the same counting `BitmapTextMultiline` does
 * as it walks words — that is what lets it colour the highlighted glyphs.
 */
export class Highlighter {
  private static readonly HIGHLIGHTER = /_(.*?)_/g
  private static readonly STRIPPER = /[ \n]/g

  public text: string

  public mask: boolean[]

  constructor(text: string) {
    const stripped = text.replace(Highlighter.STRIPPER, '')
    // Upstream sizes the mask from the stripped text, which still counts the
    // underscores, so it is a little longer than needed. Harmless, and kept.
    this.mask = new Array<boolean>(stripped.length).fill(false)

    const m = new RegExp(Highlighter.HIGHLIGHTER.source, 'g')

    let pos = 0
    let lastMatch = 0

    let match: RegExpExecArray | null
    while ((match = m.exec(stripped)) !== null) {
      pos += match.index - lastMatch
      const groupLen = match[1].length
      for (let i = pos; i < pos + groupLen; i++) {
        this.mask[i] = true
      }
      pos += groupLen
      lastMatch = m.lastIndex

      // A zero-length match would spin forever.
      if (match[0].length === 0) {
        m.lastIndex++
      }
    }

    this.text = text.replace(new RegExp(Highlighter.HIGHLIGHTER.source, 'g'), '$1')
  }

  public inverted(): boolean[] {
    return this.mask.map((v) => !v)
  }

  public isHighlighted(): boolean {
    return this.mask.includes(true)
  }
}
