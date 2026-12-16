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

import { Gizmo } from '@/watabou/noosa/Gizmo'
import { Game } from '@/watabou/noosa/Game'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Assets } from '@/pixeldungeon/Assets'
import type { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { Splash } from './Splash'

/**
 * The blue cast over a frozen character. It is not a sprite of its own: it
 * tints its target every frame, fading the tint in over half a second, and
 * shatters into droplets when it melts.
 */
export class IceBlock extends Gizmo {
  private phase = 0
  private target: CharSprite

  constructor(target: CharSprite) {
    super()
    this.target = target
    this.phase = 0
  }

  public override update(): void {
    super.update()

    this.phase += Game.elapsed * 2
    const strength = this.phase < 1 ? this.phase * 0.6 : 0.6
    this.target.tint(0.83, 1.17, 1.33, strength)
  }

  public melt(): void {
    this.target.resetColor()
    this.killAndErase()

    if (this.visible) {
      Splash.at(this.target.center(), 0xffb2d6ff, 5)
      Sample.INSTANCE.play(Assets.SND_SHATTER)
    }
  }

  public static freeze(sprite: CharSprite): IceBlock {
    const iceBlock = new IceBlock(sprite)
    sprite.parent?.add(iceBlock)
    return iceBlock
  }
}
