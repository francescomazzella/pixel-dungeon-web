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
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Weakness } from '@/pixeldungeon/actors/buffs/Weakness'
import { Level } from '@/pixeldungeon/levels/Level'
import { Ballistica } from '@/pixeldungeon/mechanics/Ballistica'
import { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { WarlockSprite } from '@/pixeldungeon/sprites/WarlockSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Char } from '../Char'
import { Mob } from './Mob'

const TIME_TO_ZAP = 1
const TXT_SHADOWBOLT_KILLED = "%s's shadow bolt killed you..."

/**
 * Throws a shadow bolt from across the room, and weakens the hero as often as
 * not. The bolt lands when the missile arrives, not when the gesture ends --
 * which is why the damage lives in its own method rather than in doAttack.
 */
export class Warlock extends Mob {
  constructor() {
    super()

    this.name = 'dwarf warlock'
    this.spriteClass = WarlockSprite

    this.HP = this.HT = 70
    this.defenseSkillBase = 18

    this.EXP = 11
    this.maxLvl = 21

    this.loot = 'POTION'
    this.lootChance = 0.83
  }

  public override damageRoll(): number {
    return Random.NormalIntRange(12, 20)
  }

  public override attackSkill(_target: Char): number {
    return 25
  }

  public override dr(): number {
    return 8
  }

  public override canAttack(enemy: Char): boolean {
    return Ballistica.cast(this.pos, enemy.pos, false, true) === enemy.pos
  }

  public override doAttack(enemy: Char): boolean {
    if (Level.adjacent(this.pos, enemy.pos)) {
      return super.doAttack(enemy)
    }

    const visible = Level.fieldOfView[this.pos] || Level.fieldOfView[enemy.pos]
    if (visible) {
      // The sprite calls onZapComplete when its missile lands.
      ;(this.sprite as WarlockSprite | null)?.zap(enemy.pos)
    } else {
      this.zap()
    }
    return !visible
  }

  private zap(): void {
    this.spend(TIME_TO_ZAP)

    const enemy = this.enemy
    if (enemy === null) {
      return
    }

    if (Char.hit(this, enemy, true)) {
      if (enemy === Dungeon.hero && Random.Int(2) === 0) {
        Buff.prolong(enemy, Weakness, Weakness.duration(enemy))
      }

      const dmg = Random.IntRange(12, 18)
      enemy.damage(dmg, this)

      if (!enemy.isAlive() && enemy === Dungeon.hero) {
        Dungeon.fail(Utils.format(ResultDescriptions.MOB, Utils.indefinite(this.name), Dungeon.depth))
        GLog.n(TXT_SHADOWBOLT_KILLED, this.name)
      }
    } else {
      enemy.sprite?.showStatus(CharSprite.NEUTRAL, enemy.defenseVerb())
    }
  }

  /** Upstream's Callback: the sprite's missile has arrived. */
  public onZapComplete(): void {
    this.zap()
    this.next()
  }

  public override description(): string {
    return (
      "When dwarves' interests have shifted from engineering to arcane arts, " +
      'warlocks have come to power in the city. They started with elemental magic, ' +
      'but soon switched to demonology and necromancy.'
    )
  }

  private static resistanceSet: Set<Type> | null = null

  public override resistances(): Set<Type> {
    if (Warlock.resistanceSet === null) {
      // Upstream's only entry is the Death enchantment, which is not ported.
      skipped('Warlock.resistances Death enchantment (needs the enchantments)')
      Warlock.resistanceSet = new Set<Type>()
    }
    return Warlock.resistanceSet
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Warlock', Warlock)
