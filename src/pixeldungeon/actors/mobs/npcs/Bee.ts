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
import { idiv, type Type } from '@/java/lang'
import { Random } from '@/watabou/utils/Random'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Poison } from '@/pixeldungeon/actors/buffs/Poison'
import { Level } from '@/pixeldungeon/levels/Level'
import { BeeSprite } from '@/pixeldungeon/sprites/BeeSprite'
import { Utils } from '@/pixeldungeon/utils/Utils'
import type { Char } from '../../Char'
import { Mob, type AiState } from '../Mob'
import { NPC } from './NPC'

const LEVEL = 'level'

/**
 * The golden bee out of a honeypot: it follows whoever freed it, fights every
 * hostile thing in sight, and loses a hit point each turn until it dies.
 */
export class Bee extends NPC {
  private level = 0

  constructor() {
    super()

    this.name = 'golden bee'
    this.spriteClass = BeeSprite

    this.viewDistance = 4

    this.WANDERING = new BeeWandering(this)

    this.flying = true
    this.state = this.WANDERING
  }

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(LEVEL, this.level)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.spawn(bundle.getInt(LEVEL))
  }

  public spawn(level: number): void {
    this.level = level

    this.HT = (3 + level) * 5
    this.defenseSkillBase = 9 + level
  }

  public override attackSkill(_target: Char): number {
    return this.defenseSkillBase
  }

  public override damageRoll(): number {
    return Random.NormalIntRange(idiv(this.HT, 10), idiv(this.HT, 4))
  }

  public override attackProc(enemy: Char, damage: number): number {
    if (enemy instanceof Mob) {
      enemy.aggro(this)
    }
    return damage
  }

  protected override act(): boolean {
    this.HP--
    if (this.HP <= 0) {
      this.die(null)
      return true
    } else {
      return super.act()
    }
  }

  protected override chooseEnemy(): Char | null {
    if (this.enemy === null || !this.enemy.isAlive()) {
      const enemies = new Set<Mob>()
      for (const mob of Dungeon.level.mobs) {
        if (mob.hostile && Level.fieldOfView[mob.pos]) {
          enemies.add(mob)
        }
      }
      return enemies.size > 0 ? (Random.element([...enemies]) as Char) : null
    } else {
      return this.enemy
    }
  }

  public override description(): string {
    return (
      'Despite their small size, golden bees tend ' +
      "to protect their master fiercely. They don't live long though."
    )
  }

  /** Walking into it swaps the two of them. */
  public override interact(): void {
    const hero = Dungeon.hero
    if (hero === null) {
      return
    }

    const curPos = this.pos

    this.moveSprite(this.pos, hero.pos)
    this.move(hero.pos)

    hero.sprite?.move(hero.pos, curPos)
    hero.move(curPos)

    hero.spend(1 / hero.speed())
    hero.busy()
  }

  private static immunitySet: Set<Type> | null = null

  public override immunities(): Set<Type> {
    if (Bee.immunitySet === null) {
      Bee.immunitySet = new Set<Type>([Poison])
    }
    return Bee.immunitySet
  }
}

/** Upstream's inner `Bee.Wandering`: with no enemy in sight it keeps to the hero. */
class BeeWandering implements AiState {
  constructor(private readonly bee: Bee) {}

  public act(enemyInFOV: boolean, _justAlerted: boolean): boolean {
    const bee = this.bee
    const hero = Dungeon.hero
    if (enemyInFOV && bee.enemy !== null) {
      bee.enemySeen = true

      bee.notice()
      bee.state = bee.HUNTING
      bee.target = bee.enemy.pos
    } else {
      bee.enemySeen = false

      const oldPos = bee.pos
      if (hero !== null && bee.getCloser(hero.pos)) {
        bee.spend(1 / bee.speed())
        return bee.moveSprite(oldPos, bee.pos)
      } else {
        bee.spend(Actor.TICK)
      }
    }
    return true
  }

  public status(): string {
    return Utils.format('This %s is wandering', this.bee.name)
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.npcs.Bee', Bee)

bindLate('Bee', Bee)
