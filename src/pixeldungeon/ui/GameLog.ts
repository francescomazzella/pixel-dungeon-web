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

import { Accessibility } from './Accessibility'
import { toInt } from '@/java/lang'
import type { BitmapTextMultiline } from '@/watabou/noosa/BitmapTextMultiline'
import { Component } from '@/watabou/noosa/ui/Component'
import type { Listener } from '@/watabou/utils/Signal'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'

export interface Entry {
  text: string
  color: number
}

/**
 * The last few messages, above the toolbar. Consecutive messages of the same
 * colour share an entry until it would pass three lines. Entries outlive the
 * scene, so the log survives a scene rebuild.
 */
export class GameLog extends Component implements Listener<string> {
  private static readonly MAX_LINES = 3

  /** Java's `matches()` anchors both ends, and its `.` skips line breaks. */
  private static readonly PUNCTUATION = /^.*[.,;?! ]$/

  private lastEntry: BitmapTextMultiline | null = null
  private lastColor = 0

  private static entries: Entry[] = []

  /**
   * Every message this game, one entry each, the last HISTORY of them: what
   * WndMessages lists. Web addition (PORTING.md, "Quality of life").
   */
  private static past: Entry[] = []
  public static readonly HISTORY = 200

  public static history(): readonly Readonly<Entry>[] {
    return GameLog.past
  }

  private readonly unlisten: () => void

  constructor() {
    super()
    GLog.update.add(this)

    this.recreateLines()
    // Web addition: a new text size or palette shows at once (Accessibility).
    this.unlisten = Accessibility.onChange(() => this.restyle())
  }

  private recreateLines(): void {
    for (const entry of GameLog.entries) {
      entry.color = Accessibility.recolor(entry.color)
      this.lastEntry = PixelScene.createMultiline(entry.text, Accessibility.logTextSize())
      this.lastEntry.hardlightColor((this.lastColor = entry.color))
      this.add(this.lastEntry)
    }
  }

  /** The lines again, in the text size and palette now set. */
  private restyle(): void {
    for (const g of this.children()) {
      if (g !== null) {
        this.remove(g)
        g.destroy()
      }
    }
    this.lastEntry = null
    this.recreateLines()
    this.layout()
  }

  /** A message as shown: its prefix turned to a colour, capitalised, ended. */
  public static parse(message: string): Entry {
    let text = message
    let color = CharSprite.DEFAULT
    if (text.startsWith(GLog.POSITIVE)) {
      text = text.substring(GLog.POSITIVE.length)
      color = CharSprite.POSITIVE
    } else if (text.startsWith(GLog.NEGATIVE)) {
      text = text.substring(GLog.NEGATIVE.length)
      color = CharSprite.NEGATIVE
    } else if (text.startsWith(GLog.WARNING)) {
      text = text.substring(GLog.WARNING.length)
      color = CharSprite.WARNING
    } else if (text.startsWith(GLog.HIGHLIGHT)) {
      text = text.substring(GLog.HIGHLIGHT.length)
      color = CharSprite.NEUTRAL
    }
    return { text: Utils.capitalize(text) + (GameLog.PUNCTUATION.test(text) ? '' : '.'), color }
  }

  /** Adds a message to the history, dropping the oldest past HISTORY. */
  public static remember(entry: Entry): void {
    GameLog.past.push(entry)
    if (GameLog.past.length > GameLog.HISTORY) {
      GameLog.past.shift()
    }
  }

  public newLine(): void {
    this.lastEntry = null
  }

  public onSignal(message: string): void {
    const { text, color } = GameLog.parse(message)
    GameLog.remember({ text, color })

    if (this.lastEntry !== null && color === this.lastColor && this.lastEntry.nLines < GameLog.MAX_LINES) {
      const lastMessage = this.lastEntry.getText()
      this.lastEntry.setText(lastMessage.length === 0 ? text : lastMessage + ' ' + text)
      this.lastEntry.measure()

      GameLog.entries[GameLog.entries.length - 1].text = this.lastEntry.getText()
    } else {
      this.lastEntry = PixelScene.createMultiline(text, Accessibility.logTextSize())
      this.lastEntry.hardlightColor(color)
      this.lastColor = color
      this.add(this.lastEntry)

      GameLog.entries.push({ text, color })
    }

    if (this.length > 0) {
      let nLines: number
      do {
        nLines = 0
        for (let i = 0; i < this.length; i++) {
          nLines += (this.members[i] as BitmapTextMultiline).nLines
        }

        if (nLines > GameLog.MAX_LINES) {
          this.remove(this.members[0] as BitmapTextMultiline)

          GameLog.entries.shift()
        }
      } while (nLines > GameLog.MAX_LINES)
      if (GameLog.entries.length === 0) {
        this.lastEntry = null
      }
    }

    this.layout()
  }

  protected override layout(): void {
    let pos = this.y
    for (let i = this.length - 1; i >= 0; i--) {
      const entry = this.members[i] as BitmapTextMultiline
      entry.maxWidth = toInt(this.width)
      entry.measure()
      entry.x = this.x
      entry.y = pos - entry.getHeight()
      pos -= entry.getHeight()
    }
  }

  public override destroy(): void {
    GLog.update.remove(this)
    this.unlisten()
    super.destroy()
  }

  public static wipe(): void {
    GameLog.entries.length = 0
    GameLog.past.length = 0
  }
}
