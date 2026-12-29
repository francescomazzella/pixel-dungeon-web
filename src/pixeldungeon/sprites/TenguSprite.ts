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
import { Shuriken } from '@/pixeldungeon/items/weapon/missiles/Shuriken'
import { late } from '@/pixeldungeon/late'
import { Animation } from '@/watabou/noosa/MovieClip'
import { TextureFilm } from '@/watabou/noosa/TextureFilm'
import { Assets } from '@/pixeldungeon/Assets'
import { Level } from '@/pixeldungeon/levels/Level'
import { MobSprite } from './MobSprite'
import { registerClass } from '@/java/registry'

export class TenguSprite extends MobSprite {
  private castAnim!: Animation

  constructor() {
    super()

    this.setTexture(Assets.TENGU)

    const frames = TextureFilm.grid(this.texture, 14, 16)

    this.idleAnim = new Animation(2, true).framesFrom(frames, 0, 0, 0, 1)

    this.runAnim = new Animation(15, false).framesFrom(frames, 2, 3, 4, 5, 0)

    this.attackAnim = new Animation(15, false).framesFrom(frames, 6, 7, 7, 0)

    this.castAnim = this.attackAnim.clone()

    this.dieAnim = new Animation(8, false).framesFrom(frames, 8, 9, 10, 10, 10, 10, 10, 10)

    // Tengu arrives in a puff rather than walking on, so it starts mid-blink.
    this.play(this.runAnim.clone())
  }

  /** Tengu does not walk: he blinks, so the sprite is placed, not tweened. */
  public override move(from: number, to: number): void {
    this.place(to)

    this.play(this.runAnim)
    this.turnTo(from, to)

    this.isMoving = true

    if (Level.water[to]) {
      late.GameScene.ripple(to)
    }

    this.ch?.onMotionComplete()
  }

  public override attack(cell: number): void {
    const ch = this.ch
    if (ch !== null && !Level.adjacent(cell, ch.pos)) {
      // At range he throws a shuriken, and the attack lands when it does.
      const missile = this.parent?.recycle(MissileSprite) as MissileSprite | null | undefined
      if (missile === null || missile === undefined) {
        ch.onAttackComplete()
      } else {
        missile.reset(ch.pos, cell, new Shuriken(), { call: () => ch.onAttackComplete() })
      }

      this.play(this.castAnim)
      this.turnTo(ch.pos, cell)
    } else {
      super.attack(cell)
    }
  }

  public override onComplete(anim: Animation): void {
    if (anim === this.runAnim) {
      this.isMoving = false
      this.idle()
    } else {
      super.onComplete(anim)
    }
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.TenguSprite', TenguSprite)
