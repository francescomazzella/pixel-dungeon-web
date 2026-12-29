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

import { toInt } from '@/java/lang'
import { registerClass } from '@/java/registry'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Journal } from '@/pixeldungeon/Journal'
import { Generator } from '@/pixeldungeon/items/Generator'
import { Weapon } from '@/pixeldungeon/items/weapon/Weapon'
import { MeleeWeapon } from '@/pixeldungeon/items/weapon/melee/MeleeWeapon'
import type { Char } from '../Char'
import { Mob } from './Mob'

/**
 * The statue guarding a statue room: it stands still until struck, then fights
 * with the enchanted weapon it holds — and drops it when it falls.
 */
export class Statue extends Mob {
  private weapon: Weapon

  constructor() {
    super()
    this.useDef('Statue')
    let weapon: Weapon
    do {
      weapon = Generator.random('WEAPON') as Weapon
    } while (!(weapon instanceof MeleeWeapon) || weapon.getLevel() < 0)
    this.weapon = weapon

    this.weapon.identify()
    this.weapon.enchant()

    this.HP = this.HT = 15 + Dungeon.depth * 5
    this.defenseSkillBase = 4 + Dungeon.depth
  }

  private static readonly WEAPON = 'weapon'

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(Statue.WEAPON, this.weapon)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.weapon = bundle.get(Statue.WEAPON) as Weapon
  }

  protected override act(): boolean {
    if (Dungeon.visible[this.pos]) {
      Journal.add('STATUE')
    }
    return super.act()
  }

  public override damageRoll(): number {
    return Random.NormalIntRange(this.weapon.min(), this.weapon.max())
  }

  public override attackSkill(_target: Char): number {
    return toInt((9 + Dungeon.depth) * this.weapon.ACU)
  }

  protected override attackDelay(): number {
    return this.weapon.DLY
  }

  public override dr(): number {
    return Dungeon.depth
  }

  public override damage(dmg: number, src: unknown): void {
    if (this.state === this.PASSIVE) {
      this.state = this.HUNTING
    }

    super.damage(dmg, src)
  }

  public override attackProc(_enemy: Char, damage: number): number {
    this.weapon.proc(this, _enemy, damage)
    return damage
  }

  public override beckon(_cell: number): void {
    // Do nothing
  }

  public override die(cause: unknown): void {
    Dungeon.level.drop(this.weapon, this.pos).sprite?.drop()
    super.die(cause)
  }

  public override destroy(): void {
    Journal.remove('STATUE')
    super.destroy()
  }

  public override reset(): boolean {
    this.state = this.PASSIVE
    return true
  }

  public override description(): string {
    return (
      "You would think that it's just another ugly statue of this dungeon, but its red glowing eyes give itself away. " +
      'While the statue itself is made of stone, the _' +
      this.weapon.getName() +
      "_, it's wielding, looks real."
    )
  }

  // Lazy, not a static initialiser: the enchantments are bound through
  // `late` and their modules have not loaded when this one is evaluated.

  /**
   * Upstream builds this in a static block; built on first use here, since
   * the Death enchantment and ScrollOfPsionicBlast come through `late` (see
   * Goo).
   */

  /** Stone has no blood for the Leech enchantment to drink. */
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Statue', Statue)
