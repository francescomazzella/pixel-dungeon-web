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
import { VisualRandom } from '@/watabou/utils/VisualRandom'
import { idiv } from '@/java/lang'
import { Animation } from '@/watabou/noosa/MovieClip'
import { AlphaTweener } from '@/watabou/noosa/tweeners/AlphaTweener'
import { ScaleTweener } from '@/watabou/noosa/tweeners/ScaleTweener'
import { Tweener } from '@/watabou/noosa/tweeners/Tweener'
import { PointF } from '@/watabou/utils/PointF'
import type { Mob } from '@/pixeldungeon/actors/mobs/Mob'
import { late } from '@/pixeldungeon/late'
import { CharSprite } from './CharSprite'
import { registerClass } from '@/java/registry'

/**
 * A monster: it shows the sleep icon while its AI is asleep, fades out when it
 * dies, and spins away when it falls into a chasm.
 *
 * Like CharSprite this is a base class, so it imports nothing from the game
 * logic — Bestiary imports every Mob, and the mobs import these sprites. The
 * Mob reference below is a type only; reading `state` needs no import.
 */
export class MobSprite extends CharSprite {
  private static readonly FADE_TIME = 3
  private static readonly FALL_TIME = 1

  public override update(): void {
    const mob = this.ch as Mob | null
    this.sleeping = mob !== null && mob.state === mob.SLEEPEING
    super.update()
  }

  public override onComplete(arg: Tweener | Animation | null): void {
    super.onComplete(arg)

    // Upstream overrides only the Animation form of onComplete.
    if (arg instanceof Tweener || arg === null) {
      return
    }

    if (arg === this.dieAnim) {
      const sprite = this
      const parent = this.parent
      parent?.add(
        new (class extends AlphaTweener {
          protected override onComplete(): void {
            sprite.killAndErase()
            parent?.erase(this)
          }
        })(this, 0, MobSprite.FADE_TIME),
      )
    }
  }

  /** Spins and shrinks out of sight, for a mob that falls into a chasm. */
  public fall(): void {
    this.origin.set(this.width / 2, this.height - idiv(late.DungeonTilemap.SIZE, 2))
    this.angularSpeed = VisualRandom.Int(2) === 0 ? -720 : 720

    const sprite = this
    const parent = this.parent
    parent?.add(
      new (class extends ScaleTweener {
        protected override onComplete(): void {
          sprite.killAndErase()
          parent?.erase(this)
        }

        protected override updateValues(progress: number): void {
          super.updateValues(progress)
          sprite.am = 1 - progress
        }
      })(this, new PointF(0, 0), MobSprite.FALL_TIME),
    )
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.MobSprite', MobSprite)
