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
import type { BitmapTextMultiline } from '@/watabou/noosa/BitmapTextMultiline'
import { Image } from '@/watabou/noosa/Image'
import { Component } from '@/watabou/noosa/ui/Component'
import type { Item } from '@/pixeldungeon/items/Item'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { ItemSprite } from '@/pixeldungeon/sprites/ItemSprite'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { HealthBar } from '@/pixeldungeon/ui/HealthBar'
import { Window } from '@/pixeldungeon/ui/Window'

/**
 * A window's heading: an icon, a label beside it, and an optional health bar.
 *
 *
 * Upstream's `health( float )` shares its name with the `health` field, so it is
 * `setHealth` here.
 */
export class IconTitle extends Component {
  private static readonly FONT_SIZE = 9

  private static readonly GAP = 2

  protected imIcon!: Image
  protected tfLabel!: BitmapTextMultiline
  protected health!: HealthBar

  private healthLvl = Number.NaN

  /** Upstream `IconTitle()` and `IconTitle( Image, String )`. */
  constructor(icon: Image | null = null, label: string | null = null) {
    super()

    if (icon !== null) {
      this.icon(icon)
    }
    if (label !== null) {
      this.label(label)
    }
  }

  /** Upstream `IconTitle( Item )`. */
  public static of(item: Item): IconTitle {
    return new IconTitle(new ItemSprite(item.getImage(), item.glowing()), Utils.capitalize(item.toString()))
  }

  protected override createChildren(): void {
    this.imIcon = new Image()
    this.add(this.imIcon)

    this.tfLabel = PixelScene.createMultiline(null, IconTitle.FONT_SIZE)
    this.tfLabel.hardlightColor(Window.TITLE_COLOR)
    this.add(this.tfLabel)

    this.health = new HealthBar()
    this.add(this.health)
  }

  protected override layout(): void {
    this.health.visible = !Number.isNaN(this.healthLvl)

    this.imIcon.x = this.x
    this.imIcon.y = this.y

    const camera = PixelScene.uiCamera
    this.tfLabel.x = PixelScene.align(camera, this.imIcon.x + this.imIcon.getWidth() + IconTitle.GAP)
    this.tfLabel.maxWidth = toInt(this.width - this.tfLabel.x)
    this.tfLabel.measure()
    this.tfLabel.y = PixelScene.align(
      camera,
      this.imIcon.height > this.tfLabel.getHeight()
        ? this.imIcon.y + (this.imIcon.getHeight() - this.tfLabel.baseLine()) / 2
        : this.imIcon.y,
    )

    if (this.health.visible) {
      this.health.setRect(
        this.tfLabel.x,
        Math.max(
          this.tfLabel.y + this.tfLabel.getHeight(),
          this.imIcon.y + this.imIcon.getHeight() - this.health.getHeight(),
        ),
        this.tfLabel.maxWidth,
        0,
      )
      this.height = this.health.bottom()
    } else {
      this.height = Math.max(
        this.imIcon.y + this.imIcon.getHeight(),
        this.tfLabel.y + this.tfLabel.getHeight(),
      )
    }
  }

  public icon(icon: Image): void {
    this.remove(this.imIcon)
    this.add((this.imIcon = icon))
  }

  /** Upstream `label( String )` and `label( String, int )`. */
  public label(label: string, color?: number): void {
    this.tfLabel.setText(label)
    if (color !== undefined) {
      this.tfLabel.hardlightColor(color)
    }
  }

  public color(color: number): void {
    this.tfLabel.hardlightColor(color)
  }

  public setHealth(value: number): void {
    this.health.setLevel((this.healthLvl = value))
    this.layout()
  }
}
