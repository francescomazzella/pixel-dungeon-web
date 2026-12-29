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

import { MissileSprite } from './MissileSprite'
import { Dart } from '@/pixeldungeon/items/weapon/missiles/Dart'
import { Animation } from '@/watabou/noosa/MovieClip'
import { TextureFilm } from '@/watabou/noosa/TextureFilm'
import { Assets } from '@/pixeldungeon/Assets'
import { Level } from '@/pixeldungeon/levels/Level'
import { MobSprite } from './MobSprite'
import { registerClass } from '@/java/registry'

export class ScorpioSprite extends MobSprite {
  private cellToAttack = 0

  constructor() {
    super()

    this.setTexture(Assets.SCORPIO)

    const frames = TextureFilm.grid(this.texture, 18, 17)

    this.idleAnim = new Animation(12, true).framesFrom(frames, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 1, 2, 1, 2)

    this.runAnim = new Animation(8, true).framesFrom(frames, 5, 5, 6, 6)

    this.attackAnim = new Animation(15, false).framesFrom(frames, 0, 3, 4)

    this.zapAnim = this.attackAnim.clone()

    this.dieAnim = new Animation(12, false).framesFrom(frames, 0, 7, 8, 9, 10)

    this.play(this.idleAnim)
  }

  public override attack(cell: number): void {
    const ch = this.ch
    if (ch !== null && !Level.adjacent(cell, ch.pos)) {
      this.cellToAttack = cell
      this.turnTo(ch.pos, cell)
      this.play(this.zapAnim)
    } else {
      super.attack(cell)
    }
  }

  public override onComplete(anim: Animation): void {
    if (anim !== this.zapAnim) {
      super.onComplete(anim)
      return
    }

    this.idle()

    // The spike flies as a dart, and the attack lands when it does.
    const ch = this.ch
    if (ch === null) {
      return
    }
    const missile = this.parent?.recycle(MissileSprite) as MissileSprite | null | undefined
    if (missile === null || missile === undefined) {
      ch.onAttackComplete()
      return
    }
    missile.reset(ch.pos, this.cellToAttack, new Dart(), { call: () => ch.onAttackComplete() })
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.ScorpioSprite', ScorpioSprite)
