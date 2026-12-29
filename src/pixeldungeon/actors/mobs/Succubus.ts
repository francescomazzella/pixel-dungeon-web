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

import { registerClass } from '@/java/registry'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Random } from '@/watabou/utils/Random'
import { Assets } from '@/pixeldungeon/Assets'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Charm } from '@/pixeldungeon/actors/buffs/Charm'
import { Light } from '@/pixeldungeon/actors/buffs/Light'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { ScrollOfLullaby } from '@/pixeldungeon/items/scrolls/ScrollOfLullaby'
import { Level } from '@/pixeldungeon/levels/Level'
import { Ballistica } from '@/pixeldungeon/mechanics/Ballistica'
import { late } from '@/pixeldungeon/late'
import type { Char } from '../Char'
import { Mob } from './Mob'

const BLINK_DELAY = 5

/**
 * Closes the distance by blinking rather than walking, and charms whoever it
 * touches -- a charmed hero cannot raise a hand against it.
 */
export class Succubus extends Mob {
  private delay = 0

  constructor() {
    super()
    this.useDef('Succubus')
    // It carries its own light, so it sees as far as a lit hero.
    this.viewDistance = Light.DISTANCE

    this.loot = new ScrollOfLullaby()
    this.lootChance = 0.05
  }

  public override attackProc(enemy: Char, damage: number): number {
    if (Random.Int(3) === 0) {
      const charm = Buff.affectFor(enemy, Charm, Charm.durationFactor(enemy) * Random.IntRange(3, 7))
      if (charm !== null) {
        charm.object = this.id()
      }
      enemy.sprite?.centerEmitter()?.start(Speck.factory(Speck.HEART), 0.2, 5)
      Sample.INSTANCE.play(Assets.SND_CHARMS)
    }
    return damage
  }

  public override getCloser(target: number): boolean {
    if (Level.fieldOfView[target] && Level.distance(this.pos, target) > 2 && this.delay <= 0) {
      this.blink(target)
      // A negative spend: the blink costs it nothing, so it can act again at once.
      this.spend(-1 / this.speed())
      return true
    }

    this.delay--
    return super.getCloser(target)
  }

  private blink(target: number): void {
    let cell = Ballistica.cast(this.pos, target, true, true)

    // If something is standing where the blink would land, stop one short.
    if (Actor.findChar(cell) !== null && Ballistica.distance > 1) {
      cell = Ballistica.trace[Ballistica.distance - 2]
    }

    late.WandOfBlink.appear(this, cell)
    this.delay = BLINK_DELAY
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Succubus', Succubus)
