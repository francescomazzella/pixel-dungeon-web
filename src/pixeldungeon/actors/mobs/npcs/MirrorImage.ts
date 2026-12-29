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

import { bindLate } from '@/pixeldungeon/late'
import { registerClass } from '@/java/registry'
import { Random } from '@/watabou/utils/Random'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Level } from '@/pixeldungeon/levels/Level'
import type { Char } from '../../Char'
import type { Mob } from '../Mob'
import { NPC } from './NPC'

const TIER = 'tier'
const ATTACK = 'attack'
const DAMAGE = 'damage'

/**
 * A copy of the hero that fights for him once and is gone.
 *
 * It keeps the numbers it was made with rather than reading them off the hero
 * again, so it does not grow stronger while it stands.
 */
export class MirrorImage extends NPC {
  public tier = 0

  private attackValue = 0
  private damageValue = 0

  constructor() {
    super()
    this.useDef('npcs.MirrorImage')
  }

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(TIER, this.tier)
    bundle.put(ATTACK, this.attackValue)
    bundle.put(DAMAGE, this.damageValue)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.tier = bundle.getInt(TIER)
    this.attackValue = bundle.getInt(ATTACK)
    this.damageValue = bundle.getInt(DAMAGE)
  }

  public duplicate(hero: Hero): void {
    this.tier = hero.tier()
    this.attackValue = hero.attackSkill(hero)
    this.damageValue = hero.damageRoll()
  }

  public override attackSkill(_target: Char): number {
    return this.attackValue
  }

  public override damageRoll(): number {
    return this.damageValue
  }

  /** One blow and it is spent. */
  public override attackProc(enemy: Char, damage: number): number {
    const dmg = super.attackProc(enemy, damage)
    this.destroy()
    this.sprite?.die()
    return dmg
  }

  protected override chooseEnemy(): Char | null {
    if (this.enemy !== null && this.enemy.isAlive()) {
      return this.enemy
    }

    const enemies = new Set<Mob>()
    for (const mob of Dungeon.level.mobs) {
      if (mob.hostile && Level.fieldOfView[mob.pos]) {
        enemies.add(mob)
      }
    }
    return enemies.size > 0 ? (Random.element([...enemies]) as Char) : null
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
}

registerClass('com.watabou.pixeldungeon.actors.mobs.npcs.MirrorImage', MirrorImage)

bindLate('MirrorImage', MirrorImage)
