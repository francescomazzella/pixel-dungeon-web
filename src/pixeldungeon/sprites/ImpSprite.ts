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
import { Assets } from '@/pixeldungeon/Assets'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { late } from '@/pixeldungeon/late'
import { MobSprite } from './MobSprite'
import { registerClass } from '@/java/registry'

/**
 * The imp. The quest-giver is drawn faint; the same sprite serves the imp
 * shopkeeper, solid. Either vanishes in a puff when it "dies".
 */
export class ImpSprite extends MobSprite {
  constructor() {
    super()

    this.setTexture(Assets.IMP)

    const frames = TextureFilm.grid(this.texture, 12, 14)

    this.idleAnim = new Animation(10, true).framesFrom(
      frames,
      0,
      1,
      2,
      3,
      0,
      1,
      2,
      3,
      0,
      0,
      0,
      4,
      4,
      4,
      4,
      4,
      4,
      4,
      4,
      4,
      4,
      0,
      1,
      2,
      3,
      0,
      1,
      2,
      3,
      0,
      1,
      3,
      0,
      0,
      0,
      4,
      4,
      4,
      4,
      4,
      4,
      4,
      4,
      0,
      0,
      0,
      4,
      4,
      4,
      4,
      4,
      4,
      4,
      4,
    )
    this.runAnim = new Animation(20, true).framesFrom(frames, 0)
    this.dieAnim = new Animation(10, false).framesFrom(frames, 0, 3, 2, 1, 0, 3, 2, 1, 0)

    this.play(this.idleAnim)
  }

  public override link(ch: Char): void {
    super.link(ch)

    // Imp comes through `late`: the npcs load after the sprites.
    if (ch instanceof late.Imp) {
      this.setAlpha(0.4)
    }
  }

  public override onComplete(arg: Tweener | Animation | null): void {
    if (arg === this.dieAnim) {
      this.emitter()?.burst(Speck.factory(Speck.WOOL), 15)
      this.killAndErase()
    } else {
      super.onComplete(arg)
    }
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.ImpSprite', ImpSprite)
