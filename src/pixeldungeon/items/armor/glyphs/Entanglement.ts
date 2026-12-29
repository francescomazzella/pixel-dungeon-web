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
import { Camera } from '@/watabou/noosa/Camera'
import { Random } from '@/watabou/utils/Random'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Roots } from '@/pixeldungeon/actors/buffs/Roots'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { EarthParticle } from '@/pixeldungeon/effects/particles/EarthParticle'
import { late } from '@/pixeldungeon/late'
import { Glowing } from '@/pixeldungeon/sprites/ItemSprite'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Glyph, type Armor } from '../Armor'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_ENTANGLEMENT = (): string => text('items.armor.glyphs.Entanglement.TXT_ENTANGLEMENT')
const GREEN = new Glowing(0x448822)

/** Roots the wearer where he stands, and wraps him in earthen armour for it. */
export class Entanglement extends Glyph {
  public override proc(armor: Armor, _attacker: Char, defender: Char, damage: number): number {
    const level = Math.max(0, armor.effectiveLevel())

    if (Random.Int(4) === 0) {
      Buff.prolong(defender, Roots, 5 - idiv(level, 5))
      // Earthroot's own armour buff, through `late`: the plants sit above
      // this package, and its class is called Armor too.
      Buff.affect(defender, late.EarthrootArmor)?.level(5 * (level + 1))

      CellEmitter.bottom(defender.pos)?.start(EarthParticle.FACTORY, 0.05, 8)
      Camera.main?.shake(1, 0.4)
    }

    return damage
  }

  public override name(armorName: string): string {
    return Utils.format(TXT_ENTANGLEMENT(), armorName)
  }

  public override glowing(): Glowing {
    return GREEN
  }
}

registerClass('com.watabou.pixeldungeon.items.armor.glyphs.Entanglement', Entanglement)
