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
import type { BitmapText } from '@/watabou/noosa/BitmapText'
import type { Image } from '@/watabou/noosa/Image'
import type { NinePatch } from '@/watabou/noosa/NinePatch'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Button } from '@/watabou/noosa/ui/Button'
import { Assets } from '@/pixeldungeon/Assets'
import { Chrome } from '@/pixeldungeon/Chrome'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'

/**
 * The standard labelled button in windows.
 *
 * Upstream's `text( String )` and `icon( Image )` share names with the `text`
 * and `icon` fields, so here they are `setText` and `setIcon`.
 */
export class RedButton extends Button {
  protected bg!: NinePatch
  protected text!: BitmapText
  protected icon: Image | null = null

  constructor(label: string) {
    super()

    this.text.setText(label)
    this.text.measure()
  }

  protected override createChildren(): void {
    super.createChildren()

    this.bg = Chrome.get('BUTTON') as NinePatch
    this.add(this.bg)

    this.text = PixelScene.createText(null, 9)
    this.add(this.text)
  }

  protected override layout(): void {
    super.layout()

    this.bg.x = this.x
    this.bg.y = this.y
    this.bg.size(this.width, this.height)

    this.text.x = this.x + toInt((this.width - this.text.getWidth()) / 2)
    this.text.y = this.y + toInt((this.height - this.text.baseLine()) / 2)

    const icon = this.icon
    // `icon` is still undefined if layout runs during construction.
    if (icon !== null && icon !== undefined) {
      icon.x = this.x + this.text.x - icon.getWidth() - 2
      icon.y = this.y + (this.height - icon.getHeight()) / 2
    }
  }

  protected override onTouchDown(): void {
    this.bg.brightness(1.2)
    Sample.INSTANCE.play(Assets.SND_CLICK)
  }

  protected override onTouchUp(): void {
    this.bg.resetColor()
  }

  public enable(value: boolean): void {
    this.active = value
    this.text.setAlpha(value ? 1.0 : 0.3)
  }

  public setText(value: string): void {
    this.text.setText(value)
    this.text.measure()
    this.layout()
  }

  public textColor(value: number): void {
    this.text.hardlightColor(value)
  }

  public setIcon(icon: Image | null): void {
    if (this.icon !== null) {
      this.remove(this.icon)
    }
    this.icon = icon
    if (this.icon !== null) {
      this.add(this.icon)
      this.layout()
    }
  }

  public reqWidth(): number {
    return this.text.getWidth() + 4
  }

  public reqHeight(): number {
    return this.text.baseLine() + 4
  }
}
