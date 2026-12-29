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

import type { Callback } from '@/watabou/utils/misc'
import { Animation } from '@/watabou/noosa/MovieClip'
import { TextureFilm } from '@/watabou/noosa/TextureFilm'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Assets } from '@/pixeldungeon/Assets'
import { MagicMissile } from '@/pixeldungeon/effects/MagicMissile'
import { MobSprite } from './MobSprite'
import { registerClass } from '@/java/registry'

export class BurningFistSprite extends MobSprite {
  private posToShoot = 0

  constructor() {
    super()

    this.setTexture(Assets.BURNING)

    const frames = TextureFilm.grid(this.texture, 24, 17)

    this.idleAnim = new Animation(2, true).framesFrom(frames, 0, 0, 1)

    this.runAnim = new Animation(3, true).framesFrom(frames, 0, 1)

    this.attackAnim = new Animation(8, false).framesFrom(frames, 0, 5, 6)

    this.dieAnim = new Animation(10, false).framesFrom(frames, 0, 2, 3, 4)

    this.play(this.idleAnim)
  }

  public override attack(cell: number): void {
    this.posToShoot = cell
    super.attack(cell)
  }

  public override onComplete(anim: Animation): void {
    if (anim !== this.attackAnim) {
      super.onComplete(anim)
      return
    }

    const ch = this.ch
    if (ch === null) {
      return
    }

    Sample.INSTANCE.play(Assets.SND_ZAP)

    // The blow lands when the bolt arrives, not when the swing ends.
    const onArrive: Callback = { call: () => ch.onAttackComplete() }
    if (this.parent !== null) {
      MagicMissile.shadow(this.parent, ch.pos, this.posToShoot, onArrive)
    } else {
      onArrive.call()
    }

    this.idle()
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.BurningFistSprite', BurningFistSprite)
