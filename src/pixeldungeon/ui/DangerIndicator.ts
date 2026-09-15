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
import type { Image } from '@/watabou/noosa/Image'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { HealthIndicator } from './HealthIndicator'
import { Icons } from './Icons'
import { Tag } from './Tag'

/** The red tag counting the enemies in view; tapping it cycles the camera through them. */
export class DangerIndicator extends Tag {
  public static readonly COLOR = 0xff4c4c

  private number!: BitmapText
  private icon!: Image

  private enemyIndex = 0

  private lastNumber = -1

  constructor() {
    super(0xff4c4c)

    this.setSize(24, 16)

    this.visible = false
  }

  protected override createChildren(): void {
    super.createChildren()

    this.number = new BitmapText('', PixelScene.font1x)
    this.add(this.number)

    this.icon = Icons.get('SKULL')
    this.add(this.icon)
  }

  protected override layout(): void {
    super.layout()

    this.icon.x = this.right() - 10
    this.icon.y = this.y + (this.height - this.icon.height) / 2

    this.placeNumber()
  }

  private placeNumber(): void {
    this.number.x = this.right() - 11 - this.number.width
    this.number.y = PixelScene.alignUI(this.y + (this.height - this.number.baseLine()) / 2)
  }

  public override update(): void {
    const hero = Dungeon.hero as Hero
    if (hero.isAlive()) {
      const v = hero.countVisibleEnemies()
      if (v !== this.lastNumber) {
        this.lastNumber = v
        if ((this.visible = this.lastNumber > 0)) {
          this.number.setText(String(this.lastNumber))
          this.number.measure()
          this.placeNumber()

          this.flash()
        }
      }
    } else {
      this.visible = false
    }

    super.update()
  }

  protected override onClick(): void {
    const target = (Dungeon.hero as Hero).visibleEnemy(this.enemyIndex++)

    const indicator = HealthIndicator.instance
    if (indicator !== null) {
      indicator.setTarget(target === indicator.target() ? null : target)
    }

    Camera.main.target = null
    if (target.sprite !== null) {
      Camera.main.focusOnVisual(target.sprite)
    }
  }
}
