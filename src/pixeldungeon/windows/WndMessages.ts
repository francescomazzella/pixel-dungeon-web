/*
 * Pixel Dungeon Web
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

import { Accessibility } from '@/pixeldungeon/ui/Accessibility'
import { toInt } from '@/java/lang'
import type { BitmapText } from '@/watabou/noosa/BitmapText'
import { Component } from '@/watabou/noosa/ui/Component'
import { text } from '@/pixeldungeon/content/Strings'
import { PixelDungeon } from '@/pixeldungeon/PixelDungeon'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { GameLog } from '@/pixeldungeon/ui/GameLog'
import { ScrollPane } from '@/pixeldungeon/ui/ScrollPane'
import { Window } from '@/pixeldungeon/ui/Window'

const WIDTH_P = 120
const WIDTH_L = 220
const HEIGHT_P = 180
const HEIGHT_L = 130
const GAP = 3

const TXT_TITLE = (): string => text('windows.WndMessages.TXT_TITLE')
const TXT_NONE = (): string => text('windows.WndMessages.TXT_NONE')

/**
 * Every message this game (GameLog.history), oldest first, opened at the
 * newest. Web addition (PORTING.md, "Quality of life"): upstream's log shows
 * the last three lines and no more.
 */
export class WndMessages extends Window {
  constructor() {
    super()
    const width = PixelDungeon.landscape() ? WIDTH_L : WIDTH_P
    this.resize(width, PixelDungeon.landscape() ? HEIGHT_L : HEIGHT_P)

    const title: BitmapText = PixelScene.createText(TXT_TITLE(), 9)
    title.hardlightColor(Window.TITLE_COLOR)
    title.measure()
    title.x = PixelScene.align(PixelScene.uiCamera, (width - title.getWidth()) / 2)
    this.add(title)

    const content = new Component()
    const history = GameLog.history()
    let pos = 0
    if (history.length === 0) {
      const none = PixelScene.createMultiline(TXT_NONE(), 6)
      none.maxWidth = width
      none.measure()
      content.add(none)
      pos = none.getHeight()
    }
    for (const entry of history) {
      const line = PixelScene.createMultiline(entry.text, Accessibility.logTextSize())
      line.hardlightColor(Accessibility.recolor(entry.color))
      line.maxWidth = toInt(width)
      line.measure()
      line.y = pos
      content.add(line)
      pos += line.getHeight() + GAP
    }
    content.setSize(width, Math.max(0, pos - GAP))

    const top = title.getHeight() + GAP
    const list = new ScrollPane(content)
    this.add(list)
    list.setRect(0, top, width, this.height - top)
    // Open at the newest.
    list.scrollTo(0, Math.max(0, content.getHeight() - list.getHeight()))
  }
}
