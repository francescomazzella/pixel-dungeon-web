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

import { Animation } from '@/watabou/noosa/MovieClip'
import { TextureFilm } from '@/watabou/noosa/TextureFilm'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { DungeonTilemap } from '@/pixeldungeon/DungeonTilemap'
import { DeathRay } from '@/pixeldungeon/effects/DeathRay'
import { MobSprite } from './MobSprite'
import { registerClass } from '@/java/registry'

export class EyeSprite extends MobSprite {
  private attackPos = 0

  constructor() {
    super()

    this.setTexture(Assets.EYE)

    const frames = TextureFilm.grid(this.texture, 16, 18)

    this.idleAnim = new Animation(8, true).framesFrom(frames, 0, 1, 2)

    this.runAnim = new Animation(12, true).framesFrom(frames, 5, 6)

    this.attackAnim = new Animation(8, false).framesFrom(frames, 4, 3)

    this.dieAnim = new Animation(8, false).framesFrom(frames, 7, 8, 9)

    this.play(this.idleAnim)
  }

  public override attack(cell: number): void {
    this.attackPos = cell
    super.attack(cell)
  }

  public override onComplete(anim: Animation): void {
    super.onComplete(anim)

    // The beam is drawn when the blink finishes, not when it starts.
    if (anim === this.attackAnim && this.ch !== null) {
      if (Dungeon.visible[this.ch.pos] || Dungeon.visible[this.attackPos]) {
        this.parent?.add(new DeathRay(this.center(), DungeonTilemap.tileCenterToWorld(this.attackPos)))
      }
    }
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.EyeSprite', EyeSprite)
