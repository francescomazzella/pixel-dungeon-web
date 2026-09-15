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

import { TextureCache } from '@/watabou/gltextures/TextureCache'
import { Image } from '@/watabou/noosa/Image'
import { Component } from '@/watabou/noosa/ui/Component'
import type { Char } from '@/pixeldungeon/actors/Char'

/** The red-and-green bar over the creature the player last targeted. */
export class HealthIndicator extends Component {
  private static readonly HEIGHT = 2

  public static instance: HealthIndicator | null = null

  private targetChar: Char | null = null

  private bg!: Image
  private level!: Image

  constructor() {
    super()

    HealthIndicator.instance = this
  }

  protected override createChildren(): void {
    this.bg = new Image(TextureCache.createSolid(0xffcc0000))
    this.bg.scale.y = HealthIndicator.HEIGHT
    this.add(this.bg)

    this.level = new Image(TextureCache.createSolid(0xff00cc00))
    this.level.scale.y = HealthIndicator.HEIGHT
    this.add(this.level)
  }

  public override update(): void {
    super.update()

    const target = this.targetChar
    if (target !== null && target.isAlive() && target.sprite !== null && target.sprite.visible) {
      const sprite = target.sprite
      this.bg.scale.x = sprite.width
      this.level.scale.x = (sprite.width * target.HP) / target.HT
      this.bg.x = this.level.x = sprite.x
      this.bg.y = this.level.y = sprite.y - HealthIndicator.HEIGHT - 1

      this.visible = true
    } else {
      this.visible = false
    }
  }

  /**
   * Upstream `target( Char )` and `target()`; the setter and getter share a name
   * with the field, so here they are `setTarget` and `target`.
   */
  public setTarget(ch: Char | null): void {
    this.targetChar = ch !== null && ch.isAlive() ? ch : null
  }

  public target(): Char | null {
    return this.targetChar
  }
}
