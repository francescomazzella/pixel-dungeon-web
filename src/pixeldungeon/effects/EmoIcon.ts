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

import { VisualRandom } from '@/watabou/utils/VisualRandom'
import { Game } from '@/watabou/noosa/Game'
import { Image } from '@/watabou/noosa/Image'
import { Icons } from '@/pixeldungeon/ui/Icons'
import { late } from '@/pixeldungeon/late'
import type { CharSprite } from '@/pixeldungeon/sprites/CharSprite'

/**
 * The little icon that bobs over a mob's head: Zs while it sleeps, an
 * exclamation mark the moment it notices you.
 *
 * It breathes by scaling between 1 and `maxSize`, and rides on its owner's
 * top-right corner rather than being a child of it, so it is never clipped.
 */
export class EmoIcon extends Image {
  protected maxSize = 2
  protected timeScale = 1
  protected growing = true
  protected owner: CharSprite

  constructor(owner: CharSprite) {
    super()

    this.owner = owner
    // GameScene comes through `late`: it builds the sprite this rides on.
    late.GameScene.effect(this)
  }

  public override update(): void {
    super.update()

    if (!this.visible) {
      return
    }

    if (this.growing) {
      this.scale.set(
        this.scale.x + Game.elapsed * this.timeScale,
        this.scale.y + Game.elapsed * this.timeScale,
      )
      if (this.scale.x > this.maxSize) {
        this.growing = false
      }
    } else {
      this.scale.set(
        this.scale.x - Game.elapsed * this.timeScale,
        this.scale.y - Game.elapsed * this.timeScale,
      )
      if (this.scale.x < 1) {
        this.growing = true
      }
    }

    this.x = this.owner.x + this.owner.width - this.width / 2
    this.y = this.owner.y - this.height
  }
}

/** Zs, drifting slowly. */
export class Sleep extends EmoIcon {
  constructor(owner: CharSprite) {
    super(owner)

    this.copy(Icons.get('SLEEP'))
    this.maxSize = 1.2
    this.timeScale = 0.5
    this.origin.set(this.width / 2, this.height / 2)
    const s = VisualRandom.FloatRange(1, this.maxSize)
    this.scale.set(s, s)
  }
}

/** An exclamation mark, pulsing fast -- it has just seen you. */
export class Alert extends EmoIcon {
  constructor(owner: CharSprite) {
    super(owner)

    this.copy(Icons.get('ALERT'))
    this.maxSize = 1.3
    this.timeScale = 2
    this.origin.set(2.5, this.height - 2.5)
    const s = VisualRandom.FloatRange(1, this.maxSize)
    this.scale.set(s, s)
  }
}
