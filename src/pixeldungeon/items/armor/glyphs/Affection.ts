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
import { idiv, toInt } from '@/java/lang'
import { GameMath } from '@/watabou/utils/misc'
import { Random } from '@/watabou/utils/Random'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Charm } from '@/pixeldungeon/actors/buffs/Charm'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { Level } from '@/pixeldungeon/levels/Level'
import { Glowing } from '@/pixeldungeon/sprites/ItemSprite'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Glyph, type Armor } from '../Armor'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_AFFECTION = (): string => text('items.armor.glyphs.Affection.TXT_AFFECTION')
const PINK = new Glowing(0xff4488)

/** Charms both of them -- the attacker for longer than the wearer. */
export class Affection extends Glyph {
  public override proc(armor: Armor, attacker: Char, defender: Char, damage: number): number {
    // Capped at 6, unlike the others: past that the charm would be absurd.
    const level = toInt(GameMath.gate(0, armor.effectiveLevel(), 6))

    if (Level.adjacent(attacker.pos, defender.pos) && Random.Int(idiv(level, 2) + 5) >= 4) {
      let duration = Random.IntRange(3, 7)

      const onAttacker = Buff.affectFor(attacker, Charm, Charm.durationFactor(attacker) * duration)
      if (onAttacker !== null) {
        onAttacker.object = defender.id()
      }
      attacker.sprite?.centerEmitter()?.start(Speck.factory(Speck.HEART), 0.2, 5)

      // The wearer gets off lighter: a fraction of the same duration.
      duration *= Random.FloatRange(0.5, 1)

      const onDefender = Buff.affectFor(defender, Charm, Charm.durationFactor(defender) * duration)
      if (onDefender !== null) {
        onDefender.object = attacker.id()
      }
      defender.sprite?.centerEmitter()?.start(Speck.factory(Speck.HEART), 0.2, 5)
    }

    return damage
  }

  public override name(armorName: string): string {
    return Utils.format(TXT_AFFECTION(), armorName)
  }

  public override glowing(): Glowing {
    return PINK
  }
}

registerClass('com.watabou.pixeldungeon.items.armor.glyphs.Affection', Affection)
