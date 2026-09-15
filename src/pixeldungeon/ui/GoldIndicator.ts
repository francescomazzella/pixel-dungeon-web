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
import { Game } from '@/watabou/noosa/Game'
import { Component } from '@/watabou/noosa/ui/Component'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'

/** The gold total that flashes over the backpack button whenever it changes. */
export class GoldIndicator extends Component {
  private static readonly TIME = 2

  private lastValue = 0

  private tf!: BitmapText

  private time = 0

  protected override createChildren(): void {
    this.tf = new BitmapText('', PixelScene.font1x)
    this.tf.hardlightColor(0xffff00)
    this.add(this.tf)

    this.visible = false
  }

  protected override layout(): void {
    this.tf.x = this.x + (this.width - this.tf.width) / 2
    this.tf.y = this.bottom() - this.tf.height
  }

  public override update(): void {
    super.update()

    if (this.visible) {
      this.time -= Game.elapsed
      if (this.time > 0) {
        this.tf.setAlpha(this.time > GoldIndicator.TIME / 2 ? 1 : (this.time * 2) / GoldIndicator.TIME)
      } else {
        this.visible = false
      }
    }

    if (Dungeon.gold !== this.lastValue) {
      this.lastValue = Dungeon.gold

      this.tf.setText(String(this.lastValue))
      this.tf.measure()

      this.visible = true
      this.time = GoldIndicator.TIME

      this.layout()
    }
  }
}
