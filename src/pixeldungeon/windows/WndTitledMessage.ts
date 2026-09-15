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

import { toInt } from '@/java/lang'
import type { Image } from '@/watabou/noosa/Image'
import type { Component } from '@/watabou/noosa/ui/Component'
import { PixelDungeon } from '@/pixeldungeon/PixelDungeon'
import { HighlightedText } from '@/pixeldungeon/ui/HighlightedText'
import { Window } from '@/pixeldungeon/ui/Window'
import { IconTitle } from './IconTitle'

/** A title bar over a message whose `_underscored_` words are highlighted. */
export class WndTitledMessage extends Window {
  private static readonly WIDTH_P = 120
  private static readonly WIDTH_L = 144

  private static readonly GAP = 2

  /** Upstream `WndTitledMessage( Component titlebar, String message )`. */
  constructor(titlebar: Component, message: string) {
    super()

    const width = PixelDungeon.landscape() ? WndTitledMessage.WIDTH_L : WndTitledMessage.WIDTH_P

    titlebar.setRect(0, 0, width, 0)
    this.add(titlebar)

    const text = new HighlightedText(6)
    text.text(message, width)
    text.setPos(titlebar.left(), titlebar.bottom() + WndTitledMessage.GAP)
    this.add(text)

    this.resize(width, toInt(text.bottom()))
  }

  /** Upstream `WndTitledMessage( Image icon, String title, String message )`. */
  public static of(icon: Image, title: string, message: string): WndTitledMessage {
    return new WndTitledMessage(new IconTitle(icon, title), message)
  }
}
