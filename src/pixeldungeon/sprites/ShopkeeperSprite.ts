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

import type { Tweener } from '@/watabou/noosa/tweeners/Tweener'
import { Animation } from '@/watabou/noosa/MovieClip'
import { TextureFilm } from '@/watabou/noosa/TextureFilm'
import { PixelParticle } from '@/watabou/noosa/particles/PixelParticle'
import { Assets } from '@/pixeldungeon/Assets'
import { MobSprite } from './MobSprite'
import { registerClass } from '@/java/registry'

/** The shopkeeper, flipping a coin each time his idle loop comes round. */
export class ShopkeeperSprite extends MobSprite {
  private coin: PixelParticle | null = null

  constructor() {
    super()

    this.setTexture(Assets.KEEPER)

    const film = TextureFilm.grid(this.texture, 14, 14)

    this.idleAnim = new Animation(10, true).framesFrom(film, 1, 1, 1, 1, 1, 0, 0, 0, 0)
    this.dieAnim = new Animation(20, false).framesFrom(film, 0)

    this.runAnim = this.idleAnim.clone()
    this.attackAnim = this.idleAnim.clone()

    this.idle()
  }

  public override onComplete(arg: Tweener | Animation | null): void {
    super.onComplete(arg)

    if (this.visible && arg === this.idleAnim) {
      if (this.coin === null) {
        this.coin = new PixelParticle()
        this.parent?.add(this.coin)
      }
      this.coin.reset(this.x + (this.flipHorizontal ? 0 : 13), this.y + 7, 0xffff00, 1, 0.5)
      this.coin.speed.y = -40
      this.coin.acc.y = +160
    }
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.ShopkeeperSprite', ShopkeeperSprite)
