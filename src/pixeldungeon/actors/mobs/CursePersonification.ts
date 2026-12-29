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

import { registerClass } from '@/java/registry'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Pushing } from '@/pixeldungeon/effects/Pushing'
import { Level } from '@/pixeldungeon/levels/Level'
import { bindLate, late } from '@/pixeldungeon/late'
import type { Char } from '../Char'
import { Mob } from './Mob'

/**
 * The curse on the sad ghost, made flesh. It knocks its target back a cell
 * with every blow, heals a point a turn, and -- killed -- turns back into the
 * ghost it was hiding, now freed.
 */
export class CursePersonification extends Mob {
  constructor() {
    super()
    this.useDef('CursePersonification')
    this.HP = this.HT = 10 + Dungeon.depth * 3
    this.defenseSkillBase = 10 + Dungeon.depth
  }

  public override attackSkill(_target: Char): number {
    return 10 + Dungeon.depth
  }

  public override attackProc(enemy: Char, damage: number): number {
    for (const ofs of Level.NEIGHBOURS8) {
      if (enemy.pos - this.pos !== ofs) {
        continue
      }

      const newPos = enemy.pos + ofs
      if ((Level.passable[newPos] || Level.avoid[newPos]) && Actor.findChar(newPos) === null) {
        Actor.addDelayed(new Pushing(enemy, enemy.pos, newPos), -1)
        enemy.pos = newPos

        // Upstream marks this FIXME, as in the bounce glyph: a mob presses
        // through mobPress, a hero through press.
        if (enemy instanceof Mob) {
          Dungeon.level.mobPress(enemy)
        } else {
          Dungeon.level.press(newPos, enemy)
        }
      }
      break
    }

    return super.attackProc(enemy, damage)
  }

  public override act(): boolean {
    if (this.HP > 0 && this.HP < this.HT) {
      this.HP++
    }
    return super.act()
  }

  /** Not a death at all: the curse lifts, and the ghost is left standing. */
  public override die(_cause: unknown): void {
    const ghost = new late.Ghost()
    ghost.state = ghost.PASSIVE
    late.Ghost.replace(this, ghost)
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.CursePersonification', CursePersonification)
bindLate('CursePersonification', CursePersonification)
