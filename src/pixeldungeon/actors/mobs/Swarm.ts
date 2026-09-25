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

import { idiv } from '@/java/lang'
import { registerClass } from '@/java/registry'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Burning } from '@/pixeldungeon/actors/buffs/Burning'
import { Poison } from '@/pixeldungeon/actors/buffs/Poison'
import { Pushing } from '@/pixeldungeon/effects/Pushing'
import { PotionOfHealing } from '@/pixeldungeon/items/potions/PotionOfHealing'
import { Level } from '@/pixeldungeon/levels/Level'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { Door } from '@/pixeldungeon/levels/features/Door'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { SwarmSprite } from '@/pixeldungeon/sprites/SwarmSprite'
import type { Char } from '../Char'
import { Mob } from './Mob'

/** Flies: every blow that does not kill them splits off another swarm. */
export class Swarm extends Mob {
  private static readonly SPLIT_DELAY = 1

  public generation = 0

  private static readonly GENERATION = 'generation'

  constructor() {
    super()

    this.name = 'swarm of flies'
    this.spriteClass = SwarmSprite

    this.HP = this.HT = 80
    this.defenseSkillBase = 5

    this.maxLvl = 10

    this.flying = true
  }

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(Swarm.GENERATION, this.generation)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.generation = bundle.getInt(Swarm.GENERATION)
  }

  public override damageRoll(): number {
    return Random.NormalIntRange(1, 4)
  }

  public override defenseProc(enemy: Char, damage: number): number {
    if (this.HP >= damage + 2) {
      const candidates: number[] = []
      const passable = Level.passable

      const neighbours = [this.pos + 1, this.pos - 1, this.pos + Level.WIDTH, this.pos - Level.WIDTH]
      for (const n of neighbours) {
        if (passable[n] && Actor.findChar(n) === null) {
          candidates.push(n)
        }
      }

      if (candidates.length > 0) {
        const clone = this.split()
        clone.HP = idiv(this.HP - damage, 2)
        clone.pos = Random.element(candidates)
        clone.state = clone.HUNTING

        if (Dungeon.level.map[clone.pos] === Terrain.DOOR) {
          Door.enter(clone.pos)
        }

        GameScene.addMobDelayed(clone, Swarm.SPLIT_DELAY)
        Actor.addDelayed(new Pushing(clone, this.pos, clone.pos), -1)

        this.HP -= clone.HP
      }
    }

    return damage
  }

  public override attackSkill(_target: Char): number {
    return 12
  }

  public override defenseVerb(): string {
    return 'evaded'
  }

  private split(): Swarm {
    const clone = new Swarm()
    clone.generation = this.generation + 1
    if (this.buff(Burning) !== null) {
      Buff.affect(clone, Burning)?.reignite(clone)
    }
    if (this.buff(Poison) !== null) {
      Buff.affect(clone, Poison)?.set(2)
    }
    return clone
  }

  protected override dropLoot(): void {
    if (Random.Int(5 * (this.generation + 1)) === 0) {
      Dungeon.level.drop(new PotionOfHealing(), this.pos).sprite?.drop()
    }
  }

  public override description(): string {
    return (
      'The deadly swarm of flies buzzes angrily. Every non-magical attack ' +
      'will split it into two smaller but equally dangerous swarms.'
    )
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Swarm', Swarm)
