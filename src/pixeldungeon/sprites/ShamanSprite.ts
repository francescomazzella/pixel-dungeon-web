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
import { Lightning } from '@/pixeldungeon/effects/Lightning'
import { MobSprite } from './MobSprite'
import { registerClass } from '@/java/registry'

export class ShamanSprite extends MobSprite {
  constructor() {
    super()
    this.useLook('sprites.ShamanSprite')

    // Upstream clones the attack animation for the zap; the gesture is the same.
    this.zapAnim = this.anim('attackAnim').clone()

    this.play(this.idleAnim)
  }

  private readonly points = [0, 0]

  public override zap(pos: number): void {
    const ch = this.ch
    if (ch !== null) {
      this.points[0] = ch.pos
      this.points[1] = pos
      this.parent?.add(new Lightning(this.points, 2, null))

      this.turnTo(ch.pos, pos)
    }
    this.play(this.zapAnim)
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.ShamanSprite', ShamanSprite)
