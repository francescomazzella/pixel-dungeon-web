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

import { BitmapText } from '@/watabou/noosa/BitmapText'
import { Camera } from '@/watabou/noosa/Camera'
import { Game } from '@/watabou/noosa/Game'
import { Image } from '@/watabou/noosa/Image'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Component } from '@/watabou/noosa/ui/Component'
import { Assets } from '@/pixeldungeon/Assets'
import { Badges, type Badge } from '@/pixeldungeon/Badges'
import { BadgeBanner } from '@/pixeldungeon/effects/BadgeBanner'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { WndBadge } from '@/pixeldungeon/windows/WndBadge'
import { ScrollPane } from './ScrollPane'

const HEIGHT = 20

/**
 * The earned badges, one per row, scrollable. `global` picks the lifetime set
 * over the ones this run has collected.
 */
export class BadgesList extends ScrollPane {
  private items: ListItem[] = []

  constructor(global: boolean) {
    super(new Component())

    for (const badge of Badges.filtered(global)) {
      if (Badges.image(badge) === -1) {
        continue
      }

      const item = new ListItem(badge)
      this.content.add(item)
      this.items.push(item)
    }
  }

  protected override layout(): void {
    let pos = 0

    for (const item of this.items) {
      item.setRect(0, pos, this.width, HEIGHT)
      pos += HEIGHT
    }

    this.content.setSize(this.width, pos)

    super.layout()
  }

  public override onClick(x: number, y: number): void {
    for (const item of this.items) {
      if (item.onBadgeClick(x, y)) {
        break
      }
    }
  }
}

/**
 * Upstream this is a non-static inner class. Its `onClick( x, y )` is not the
 * Button hook of the same name -- it is a hit test the list calls on each row
 * in turn -- so it takes a distinct name here rather than looking like an
 * override of something it is not.
 */
class ListItem extends Component {
  private readonly badge: Badge

  private icon!: Image
  private label!: BitmapText

  constructor(badge: Badge) {
    super()

    this.badge = badge
    this.icon.copy(BadgeBanner.image(Badges.image(badge)))
    this.label.setText(Badges.description(badge))
  }

  protected override createChildren(): void {
    this.icon = new Image()
    this.add(this.icon)

    this.label = PixelScene.createText('', 6)
    this.add(this.label)
  }

  protected override layout(): void {
    this.icon.x = this.x
    this.icon.y = PixelScene.align(Camera.main, this.y + (this.height - this.icon.height) / 2)

    this.label.x = this.icon.x + this.icon.width + 2
    this.label.y = PixelScene.align(Camera.main, this.y + (this.height - this.label.baseLine()) / 2)
  }

  public onBadgeClick(x: number, y: number): boolean {
    if (this.inside(x, y)) {
      Sample.INSTANCE.play(Assets.SND_CLICK, 0.7, 0.7, 1.2)
      Game.getScene()?.add(new WndBadge(this.badge))
      return true
    }
    return false
  }
}
