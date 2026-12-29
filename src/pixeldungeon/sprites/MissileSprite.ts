/*
 * Pixel Dungeon
 * Copyright (C) 2012-2015 Oleg Dolya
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

import { PosTweener } from '@/watabou/noosa/tweeners/PosTweener'
import type { Tweener, TweenerListener } from '@/watabou/noosa/tweeners/Tweener'
import type { Callback } from '@/watabou/utils/misc'
import { PointF } from '@/watabou/utils/PointF'
import { DungeonTilemap } from '@/pixeldungeon/DungeonTilemap'
import type { Item } from '@/pixeldungeon/items/Item'
import { type Glowing, ItemSprite } from './ItemSprite'
import { ItemSpriteSheet } from './ItemSpriteSheet'
import { registerClass } from '@/java/registry'

const SPEED = 240

/**
 * Something thrown, in flight from one cell to another. Darts and javelins
 * fly point first; everything else spins, a shuriken or boomerang twice as
 * fast. Landing kills it and calls back.
 */
export class MissileSprite extends ItemSprite implements TweenerListener {
  private callback: Callback | null = null

  constructor() {
    super()
    this.originToCenter()
  }

  /** Upstream `reset( int, int, Item, Callback )`. */
  public reset(from: number, to: number, item: Item | null, listener: Callback | null): void {
    if (item === null) {
      this.resetImage(from, to, 0, null, listener)
    } else {
      this.resetImage(from, to, item.getImage(), item.glowing(), listener)
    }
  }

  /** Upstream `reset( int, int, int, Glowing, Callback )`. */
  public resetImage(
    from: number,
    to: number,
    image: number,
    glowing: Glowing | null,
    listener: Callback | null,
  ): void {
    this.revive()

    this.view(image, glowing)

    this.callback = listener

    this.setPoint(DungeonTilemap.tileToWorld(from))
    const dest = DungeonTilemap.tileToWorld(to)

    const d = PointF.diff(dest, this.point())
    this.speed.setPoint(d).normalize().scale(SPEED)

    if (
      image === ItemSpriteSheet.DART ||
      image === ItemSpriteSheet.INCENDIARY_DART ||
      image === ItemSpriteSheet.CURARE_DART ||
      image === ItemSpriteSheet.JAVELIN
    ) {
      // Point first, along the line of flight.
      this.angularSpeed = 0
      this.angle = 135 - (Math.atan2(d.x, d.y) / 3.1415926) * 180
    } else {
      this.angularSpeed =
        image === ItemSpriteSheet.SHURIKEN || image === ItemSpriteSheet.BOOMERANG ? 1440 : 720
    }

    const tweener = new PosTweener(this, dest, d.length() / SPEED)
    tweener.listener = this
    this.parent?.add(tweener)
  }

  public onComplete(_tweener: Tweener): void {
    this.kill()
    this.callback?.call()
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.MissileSprite', MissileSprite)
