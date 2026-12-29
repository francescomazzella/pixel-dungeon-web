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
import { Blob } from '@/pixeldungeon/actors/blobs/Blob'
import { ToxicGas } from '@/pixeldungeon/actors/blobs/ToxicGas'
import { Level } from '@/pixeldungeon/levels/Level'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { Glowing } from '@/pixeldungeon/sprites/ItemSprite'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Glyph, type Armor } from '../Armor'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_STENCH = (): string => text('items.armor.glyphs.Stench.TXT_STENCH')
const GREEN = new Glowing(0x22cc44)

/** Answers a blow with a cloud of toxic gas around whoever struck it. */
export class Stench extends Glyph {
  public override proc(armor: Armor, attacker: Char, defender: Char, damage: number): number {
    const level = Math.max(0, armor.effectiveLevel())

    if (Level.adjacent(attacker.pos, defender.pos) && Random.Int(level + 5) >= 4) {
      GameScene.addBlob(Blob.seed(attacker.pos, 20, ToxicGas))
    }

    return damage
  }

  public override name(armorName: string): string {
    return Utils.format(TXT_STENCH(), armorName)
  }

  public override glowing(): Glowing {
    return GREEN
  }
}

registerClass('com.watabou.pixeldungeon.items.armor.glyphs.Stench', Stench)
