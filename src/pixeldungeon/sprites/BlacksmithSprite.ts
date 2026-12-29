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
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Emitter } from '@/watabou/noosa/particles/Emitter'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { late } from '@/pixeldungeon/late'
import { MobSprite } from './MobSprite'
import { registerClass } from '@/java/registry'

/** The troll at his anvil: each time his idle loop ends, a hammer blow throws sparks. */
export class BlacksmithSprite extends MobSprite {
  private sparks: Emitter | null = null

  constructor() {
    super()

    this.setTexture(Assets.TROLL)

    const frames = TextureFilm.grid(this.texture, 13, 16)

    this.idleAnim = new Animation(15, true).framesFrom(frames, 0, 0, 0, 0, 0, 0, 0, 1, 2, 2, 2, 3)
    this.runAnim = new Animation(20, true).framesFrom(frames, 0)
    this.dieAnim = new Animation(20, false).framesFrom(frames, 0)

    this.play(this.idleAnim)
  }

  public override link(ch: Char): void {
    super.link(ch)

    // Upstream names this field `emitter`, which the port's CharSprite
    // already uses for its own emitter().
    this.sparks = new Emitter()
    this.sparks.autoKill = false
    this.sparks.pos(this.x + 7, this.y + 12)
    this.parent?.add(this.sparks)
  }

  public override update(): void {
    super.update()
    if (this.sparks !== null) {
      this.sparks.visible = this.visible
    }
  }

  public override onComplete(arg: Tweener | Animation | null): void {
    super.onComplete(arg)

    if (this.visible && this.sparks !== null && arg === this.idleAnim) {
      this.sparks.burst(Speck.factory(Speck.FORGE), 3)

      const hero = Dungeon.hero
      if (this.ch !== null && hero !== null) {
        // Fainter the further off the hero is. Level comes through `late`:
        // sprites load before the levels.
        const volume = 0.2 / late.Level.distance(this.ch.pos, hero.pos)
        Sample.INSTANCE.play(Assets.SND_EVOKE, volume, volume, 0.8)
      }
    }
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.BlacksmithSprite', BlacksmithSprite)
