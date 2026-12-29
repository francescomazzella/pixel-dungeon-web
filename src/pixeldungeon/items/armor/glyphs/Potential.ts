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
import { Camera } from '@/watabou/noosa/Camera'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Lightning } from '@/pixeldungeon/effects/Lightning'
import { Level } from '@/pixeldungeon/levels/Level'
import { LightningTrap } from '@/pixeldungeon/levels/traps/LightningTrap'
import { Glowing } from '@/pixeldungeon/sprites/ItemSprite'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Glyph, type Armor } from '../Armor'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_POTENTIAL = (): string => text('items.armor.glyphs.Potential.TXT_POTENTIAL')
const BLUE = new Glowing(0x66ccee)

/** Discharges into the attacker, and into the wearer for rather less. */
export class Potential extends Glyph {
  public override proc(armor: Armor, attacker: Char, defender: Char, damage: number): number {
    const level = Math.max(0, armor.effectiveLevel())

    if (Level.adjacent(attacker.pos, defender.pos) && Random.Int(level + 7) >= 6) {
      let dmg = Random.IntRange(1, damage)
      attacker.damage(dmg, LightningTrap.LIGHTNING)

      // The backlash is a fraction of what the attacker took.
      dmg = Random.IntRange(1, dmg)
      defender.damage(dmg, LightningTrap.LIGHTNING)
      this.checkOwner(defender)

      if (defender === Dungeon.hero) {
        Camera.main?.shake(2, 0.3)
      }

      const points = [attacker.pos, defender.pos]
      attacker.sprite?.parent?.add(new Lightning(points, 2, null))
    }

    return damage
  }

  public override name(armorName: string): string {
    return Utils.format(TXT_POTENTIAL(), armorName)
  }

  public override glowing(): Glowing {
    return BLUE
  }
}

registerClass('com.watabou.pixeldungeon.items.armor.glyphs.Potential', Potential)
