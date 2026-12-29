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
import { idiv } from '@/java/lang'
import { Random } from '@/watabou/utils/Random'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Lightning } from '@/pixeldungeon/effects/Lightning'
import { SparkParticle } from '@/pixeldungeon/effects/particles/SparkParticle'
import { Level } from '@/pixeldungeon/levels/Level'
import { LightningTrap } from '@/pixeldungeon/levels/traps/LightningTrap'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Enchantment, type Weapon } from '../Weapon'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_SHOCKING = (): string => text('items.weapon.enchantments.Shock.TXT_SHOCKING')

/**
 * Arcs from what it hits to whatever is standing next to that, weakening each
 * jump -- the wand of lightning's trick, on a blade.
 */
export class Shock extends Enchantment {
  private affected: Char[] = []
  private points: number[] = new Array<number>(20).fill(0)
  private nPoints = 0

  public override proc(weapon: Weapon, attacker: Char, defender: Char, damage: number): boolean {
    const level = Math.max(0, weapon.effectiveLevel())

    if (Random.Int(level + 4) < 3) {
      return false
    }

    this.points[0] = attacker.pos
    this.nPoints = 1

    // The attacker counts as already struck, so the arc never comes back.
    this.affected = [attacker]

    this.hit(defender, Random.IntBetween(1, idiv(damage, 2)))

    attacker.sprite?.parent?.add(new Lightning(this.points, this.nPoints, null))

    return true
  }

  private hit(ch: Char, damage: number): void {
    if (damage < 1) {
      return
    }

    this.affected.push(ch)
    ch.damage(Level.water[ch.pos] && !ch.flying ? damage * 2 : damage, LightningTrap.LIGHTNING)
    ch.sprite?.centerEmitter()?.burst(SparkParticle.FACTORY, 3)
    ch.sprite?.flash()

    this.points[this.nPoints++] = ch.pos

    const ns = new Set<Char>()
    for (const ofs of Level.NEIGHBOURS8) {
      const n = Actor.findChar(ch.pos + ofs)
      if (n !== null && !this.affected.includes(n)) {
        ns.add(n)
      }
    }

    if (ns.size > 0) {
      this.hit(Random.element([...ns]) as Char, Random.IntBetween(idiv(damage, 2), damage))
    }
  }

  public override name(weaponName: string): string {
    return Utils.format(TXT_SHOCKING(), weaponName)
  }
}

registerClass('com.watabou.pixeldungeon.items.weapon.enchantments.Shock', Shock)
