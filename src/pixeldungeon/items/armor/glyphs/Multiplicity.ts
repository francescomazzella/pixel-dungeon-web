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
import { Level } from '@/pixeldungeon/levels/Level'
import { late } from '@/pixeldungeon/late'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { Glowing } from '@/pixeldungeon/sprites/ItemSprite'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Glyph, type Armor } from '../Armor'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_MULTIPLICITY = (): string => text('items.armor.glyphs.Multiplicity.TXT_MULTIPLICITY')
const PINK = new Glowing(0xccaa88)

/**
 * Splits off a mirror image of the wearer, at the cost of some of his health.
 *
 */
export class Multiplicity extends Glyph {
  public override proc(armor: Armor, _attacker: Char, defender: Char, damage: number): number {
    const level = Math.max(0, armor.effectiveLevel())

    if (Random.Int(idiv(level, 2) + 6) >= 5) {
      const respawnPoints: number[] = []
      for (const ofs of Level.NEIGHBOURS8) {
        const p = defender.pos + ofs
        if (Actor.findChar(p) === null && (Level.passable[p] || Level.avoid[p])) {
          respawnPoints.push(p)
        }
      }

      if (respawnPoints.length > 0) {
        const mob = new late.MirrorImage()
        mob.duplicate(defender as InstanceType<typeof late.Hero>)
        GameScene.addMob(mob)
        late.WandOfBlink.appear(mob, Random.element(respawnPoints) as number)

        defender.damage(Random.IntRange(1, idiv(defender.HT, 6)), this)
        this.checkOwner(defender)
      }
    }

    return damage
  }

  public override name(armorName: string): string {
    return Utils.format(TXT_MULTIPLICITY(), armorName)
  }

  public override glowing(): Glowing {
    return PINK
  }
}

registerClass('com.watabou.pixeldungeon.items.armor.glyphs.Multiplicity', Multiplicity)
