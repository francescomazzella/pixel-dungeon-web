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
import { Random } from '@/watabou/utils/Random'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Burning } from '@/pixeldungeon/actors/buffs/Burning'
import { Frost } from '@/pixeldungeon/actors/buffs/Frost'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { FlameParticle } from '@/pixeldungeon/effects/particles/FlameParticle'
import { SnowParticle } from '@/pixeldungeon/effects/particles/SnowParticle'
import { Level } from '@/pixeldungeon/levels/Level'
import { Glowing } from '@/pixeldungeon/sprites/ItemSprite'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Glyph, type Armor } from '../Armor'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_ANTI_ENTROPY = (): string => text('items.armor.glyphs.AntiEntropy.TXT_ANTI_ENTROPY')
const BLUE = new Glowing(0x0000ff)

/** Moves the heat the wrong way: freezes the attacker and sets the wearer alight. */
export class AntiEntropy extends Glyph {
  public override proc(armor: Armor, attacker: Char, defender: Char, damage: number): number {
    const level = Math.max(0, armor.effectiveLevel())

    if (Level.adjacent(attacker.pos, defender.pos) && Random.Int(level + 6) >= 5) {
      Buff.prolong(attacker, Frost, Frost.duration(attacker) * Random.FloatRange(1, 1.5))
      CellEmitter.get(attacker.pos)?.start(SnowParticle.FACTORY, 0.2, 6)

      Buff.affect(defender, Burning)?.reignite(defender)
      defender.sprite?.emitter()?.burst(FlameParticle.FACTORY, 5)
    }

    return damage
  }

  public override name(armorName: string): string {
    return Utils.format(TXT_ANTI_ENTROPY(), armorName)
  }

  public override glowing(): Glowing {
    return BLUE
  }
}

registerClass('com.watabou.pixeldungeon.items.armor.glyphs.AntiEntropy', AntiEntropy)
