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
import { registerClass } from '@/java/registry'
import type { Type } from '@/java/lang'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { ResultDescriptions } from '@/pixeldungeon/ResultDescriptions'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Light } from '@/pixeldungeon/actors/buffs/Light'
import { Terror } from '@/pixeldungeon/actors/buffs/Terror'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { PurpleParticle } from '@/pixeldungeon/effects/particles/PurpleParticle'
import { Dewdrop } from '@/pixeldungeon/items/Dewdrop'
import { Ballistica } from '@/pixeldungeon/mechanics/Ballistica'
import { late } from '@/pixeldungeon/late'
import { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { EyeSprite } from '@/pixeldungeon/sprites/EyeSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Char } from '../Char'
import { Mob } from './Mob'

const TXT_DEATHGAZE_KILLED = "%s's deathgaze killed you..."

/**
 * A beam that does not stop at its target: everything standing along the line
 * is hit, allies included.
 */
export class Eye extends Mob {
  constructor() {
    super()

    this.name = 'evil eye'
    this.spriteClass = EyeSprite

    this.HP = this.HT = 100
    this.defenseSkillBase = 20
    // It glows, so it sees as far as a lit hero.
    this.viewDistance = Light.DISTANCE

    this.EXP = 13
    this.maxLvl = 25

    this.flying = true

    this.loot = new Dewdrop()
    this.lootChance = 0.5
  }

  public override dr(): number {
    return 10
  }

  private hitCell = 0

  public override canAttack(enemy: Char): boolean {
    // The ray passes through: it can fire at anything on the line, even past
    // something else standing in the way.
    this.hitCell = Ballistica.cast(this.pos, enemy.pos, true, false)
    for (let i = 1; i < Ballistica.distance; i++) {
      if (Ballistica.trace[i] === enemy.pos) {
        return true
      }
    }
    return false
  }

  public override attackSkill(_target: Char): number {
    return 30
  }

  protected override attackDelay(): number {
    return 1.6
  }

  public override doAttack(enemy: Char): boolean {
    this.spend(this.attackDelay())

    let rayVisible = false
    for (let i = 0; i < Ballistica.distance; i++) {
      if (Dungeon.visible[Ballistica.trace[i]]) {
        rayVisible = true
      }
    }

    if (rayVisible) {
      // The sprite draws the beam and calls back when it lands.
      this.sprite?.attack(this.hitCell)
      return false
    }

    this.attack(enemy)
    return true
  }

  public override attack(_enemy: Char): boolean {
    for (let i = 1; i < Ballistica.distance; i++) {
      const pos = Ballistica.trace[i]
      const ch = Actor.findChar(pos)
      if (ch === null) {
        continue
      }

      if (Char.hit(this, ch, true)) {
        ch.damage(Random.NormalIntRange(14, 20), this)

        if (Dungeon.visible[pos]) {
          ch.sprite?.flash()
          CellEmitter.center(pos)?.burst(PurpleParticle.BURST, Random.IntRange(1, 2))
        }

        if (!ch.isAlive() && ch === Dungeon.hero) {
          Dungeon.fail(Utils.format(ResultDescriptions.MOB, Utils.indefinite(this.name), Dungeon.depth))
          GLog.n(TXT_DEATHGAZE_KILLED, this.name)
        }
      } else {
        ch.sprite?.showStatus(CharSprite.NEUTRAL, ch.defenseVerb())
      }
    }

    return true
  }

  public override description(): string {
    return (
      'One of this demon\'s other names is "orb of hatred", because when it sees an enemy, ' +
      'it uses its deathgaze recklessly, often ignoring its allies and wounding them.'
    )
  }

  private static resistanceSet: Set<Type> | null = null

  public override resistances(): Set<Type> {
    if (Eye.resistanceSet === null) {
      // Upstream also lists the Death and Leech enchantments, neither ported.
      skipped('Eye.resistances Death and Leech enchantments (need the enchantments)')
      Eye.resistanceSet = new Set<Type>([late.WandOfDisintegration])
    }
    return Eye.resistanceSet
  }

  private static immunitySet: Set<Type> | null = null

  public override immunities(): Set<Type> {
    if (Eye.immunitySet === null) {
      Eye.immunitySet = new Set<Type>([Terror])
    }
    return Eye.immunitySet
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Eye', Eye)
