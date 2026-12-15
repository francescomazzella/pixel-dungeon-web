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
import { skipped } from '@/java/notPorted'
import { Animation } from '@/watabou/noosa/MovieClip'
import { TextureFilm } from '@/watabou/noosa/TextureFilm'
import { Assets } from '@/pixeldungeon/Assets'
import { MobSprite } from './MobSprite'

export class ShamanSprite extends MobSprite {
  constructor() {
    super()

    this.setTexture(Assets.SHAMAN)

    const frames = TextureFilm.grid(this.texture, 12, 15)

    this.idleAnim = new Animation(2, true).framesFrom(frames, 0, 0, 0, 1, 0, 0, 1, 1)

    this.runAnim = new Animation(12, true).framesFrom(frames, 4, 5, 6, 7)

    this.attackAnim = new Animation(12, false).framesFrom(frames, 2, 3, 0)

    // Upstream clones the attack animation for the zap; the gesture is the same.
    this.zapAnim = this.attackAnim.clone()

    this.dieAnim = new Animation(12, false).framesFrom(frames, 8, 9, 10)

    this.play(this.idleAnim)
  }

  public override zap(pos: number): void {
    // Upstream draws a Lightning bolt between the two cells; the effect is not
    // ported, so the shaman makes the gesture and the bolt lands unseen.
    skipped('ShamanSprite.zap Lightning')

    const ch = this.ch
    if (ch !== null) {
      this.turnTo(ch.pos, pos)
    }
    this.play(this.zapAnim)
  }
}
