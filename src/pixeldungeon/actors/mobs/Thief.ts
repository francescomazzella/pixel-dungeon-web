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
import { RingOfHaggler } from '@/pixeldungeon/items/rings/RingOfHaggler'
import { registerClass } from '@/java/registry'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Terror } from '@/pixeldungeon/actors/buffs/Terror'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Gold } from '@/pixeldungeon/items/Gold'
import type { Item } from '@/pixeldungeon/items/Item'
import { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { ThiefSprite } from '@/pixeldungeon/sprites/ThiefSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import type { Char } from '../Char'
import { Fleeing, Mob } from './Mob'

/** Grabs something from the hero's pack and runs, dropping gold as it is hit. */
export class Thief extends Mob {
  protected static readonly TXT_STOLE = '%s stole %s from you!'
  protected static readonly TXT_CARRIES = '\n\n%s is carrying a _%s_. Stolen obviously.'

  public item: Item | null = null

  constructor() {
    super()

    this.name = 'crazy thief'
    this.spriteClass = ThiefSprite

    this.HP = this.HT = 20
    this.defenseSkillBase = 12

    this.EXP = 5
    this.maxLvl = 10

    this.loot = RingOfHaggler
    this.lootChance = 0.01

    this.FLEEING = new ThiefFleeing(this)
  }

  private static readonly ITEM = 'item'

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(Thief.ITEM, this.item)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.item = bundle.get(Thief.ITEM) as Item | null
  }

  public override damageRoll(): number {
    return Random.NormalIntRange(1, 7)
  }

  protected override attackDelay(): number {
    return 0.5
  }

  public override die(cause: unknown): void {
    super.die(cause)

    if (this.item !== null) {
      Dungeon.level.drop(this.item, this.pos).sprite?.drop()
    }
  }

  public override attackSkill(_target: Char): number {
    return 12
  }

  public override dr(): number {
    return 3
  }

  public override attackProc(enemy: Char, damage: number): number {
    if (this.item === null && enemy === (Dungeon.hero as Char | null) && this.steal(enemy as Hero)) {
      this.state = this.FLEEING
    }

    return damage
  }

  public override defenseProc(_enemy: Char, damage: number): number {
    if (this.state === this.FLEEING) {
      Dungeon.level.drop(new Gold(), this.pos).sprite?.drop()
    }

    return damage
  }

  protected steal(hero: Hero): boolean {
    const item = hero.belongings.randomUnequipped()
    if (item !== null) {
      GLog.w(Thief.TXT_STOLE, this.name, item.getName())

      item.detachAll(hero.belongings.backpack)
      this.item = item

      return true
    } else {
      return false
    }
  }

  public override description(): string {
    let desc =
      'Deeper levels of the dungeon have always been a hiding place for all kinds of criminals. ' +
      'Not all of them could keep a clear mind during their extended periods so far from daylight. Long ago, ' +
      'these crazy thieves and bandits have forgotten who they are and why they steal.'

    if (this.item !== null) {
      desc += Utils.format(Thief.TXT_CARRIES, Utils.capitalize(this.name), this.item.getName())
    }

    return desc
  }

  /**
   * Upstream's inner Fleeing class reads Mob's protected TXT_RAGE directly; a
   * TypeScript class outside the Mob hierarchy cannot, so this passes it out.
   */
  public static rageText(): string {
    return Mob.TXT_RAGE
  }
}

/** Upstream `Thief.Fleeing`: cornered and unafraid, it turns and fights. */
class ThiefFleeing extends Fleeing {
  protected override nowhereToRun(): void {
    const mob = this.mob
    if (mob.buff(Terror) === null) {
      mob.sprite?.showStatus(CharSprite.NEGATIVE, Thief.rageText())
      mob.state = mob.HUNTING
    } else {
      super.nowhereToRun()
    }
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Thief', Thief)

// Reached through `late`; see late.ts.
bindLate('Thief', Thief)
