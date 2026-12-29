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

import { bindLate } from '@/pixeldungeon/late'
import { registerClass } from '@/java/registry'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import type { Char } from '../../Char'
import { NPC } from './NPC'

/** The king of the sewer rats, asleep in his treasure room; untouchable, and not interested. */
export class RatKing extends NPC {
  constructor() {
    super()
    this.useDef('npcs.RatKing')
  }

  public override defenseSkill(_enemy: Char): number {
    return 1000
  }

  public override speed(): number {
    return 2
  }

  protected override chooseEnemy(): Char | null {
    return null
  }

  public override damage(_dmg: number, _src: unknown): void {}

  public override add(_buff: Buff): void {}

  public override reset(): boolean {
    return true
  }

  public override interact(): void {
    const hero = Dungeon.hero
    if (hero !== null) {
      this.sprite?.turnTo(this.pos, hero.pos)
    }
    if (this.state === this.SLEEPEING) {
      this.notice()
      this.yell("I'm not sleeping!")
      this.state = this.WANDERING
    } else {
      this.yell("What is it? I have no time for this nonsense. My kingdom won't rule itself!")
    }
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.npcs.RatKing', RatKing)

bindLate('RatKing', RatKing)
