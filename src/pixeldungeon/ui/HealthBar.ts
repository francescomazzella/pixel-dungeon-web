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
import { ColorBlock } from '@/watabou/noosa/ColorBlock'
import { Component } from '@/watabou/noosa/ui/Component'

/**
 * A thin red-and-green bar. Upstream's `level( float )` shares its name with the
 * `level` field, so it is `setLevel` here.
 */
export class HealthBar extends Component {
  // The colours are the palette's (Accessibility): upstream's red under green.

  private static readonly HEIGHT = 2

  private hpBg!: ColorBlock
  private hpLvl!: ColorBlock

  private level = 0

  protected override createChildren(): void {
    this.hpBg = new ColorBlock(1, 1, Accessibility.palette().hpBg)
    this.add(this.hpBg)

    this.hpLvl = new ColorBlock(1, 1, Accessibility.palette().hpLvl)
    this.add(this.hpLvl)

    this.height = HealthBar.HEIGHT
  }

  protected override layout(): void {
    this.hpBg.x = this.hpLvl.x = this.x
    this.hpBg.y = this.hpLvl.y = this.y

    this.hpBg.size(this.width, HealthBar.HEIGHT)
    this.hpLvl.size(this.width * this.level, HealthBar.HEIGHT)

    this.height = HealthBar.HEIGHT
  }

  public setLevel(value: number): void {
    this.level = value
    this.layout()
  }
}
