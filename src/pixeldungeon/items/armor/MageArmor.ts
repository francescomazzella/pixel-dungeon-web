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
import { toInt } from '@/java/lang'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Burning } from '@/pixeldungeon/actors/buffs/Burning'
import { Roots } from '@/pixeldungeon/actors/buffs/Roots'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { ElmoParticle } from '@/pixeldungeon/effects/particles/ElmoParticle'
import { Level } from '@/pixeldungeon/levels/Level'
import { bindLate } from '@/pixeldungeon/late'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { ClassArmor } from './ClassArmor'

const AC_SPECIAL = 'MOLTEN EARTH'

const TXT_NOT_MAGE = 'Only mages can use this armor!'

/** The mage's: molten earth, setting everything in sight alight and rooting it. */
export class MageArmor extends ClassArmor {
  constructor() {
    super()

    this.name = 'mage robe'
    this.image = ItemSpriteSheet.ARMOR_MAGE
  }

  public special(): string {
    return AC_SPECIAL
  }

  public override desc(): string {
    return (
      'Wearing this gorgeous robe, a mage can cast a spell of molten earth: all the enemies ' +
      'in his field of view will be set on fire and unable to move at the same time.'
    )
  }

  public doSpecial(): void {
    const user = MageArmor.curUser as Hero

    for (const mob of Dungeon.level.mobs) {
      if (Level.fieldOfView[mob.pos]) {
        Buff.affect(mob, Burning)?.reignite(mob)
        Buff.prolong(mob, Roots, 3)
      }
    }

    user.HP -= toInt(user.HP / 3)
    user.spend(Actor.TICK)
    user.sprite?.operate(user.pos)
    user.busy()

    user.sprite?.centerEmitter()?.start(ElmoParticle.FACTORY, 0.15, 4)
    Sample.INSTANCE.play(Assets.SND_READ)
  }

  public override doEquip(hero: Hero): boolean {
    if (hero.heroClass === 'MAGE') {
      return super.doEquip(hero)
    }
    GLog.w(TXT_NOT_MAGE)
    return false
  }
}

registerClass('com.watabou.pixeldungeon.items.armor.MageArmor', MageArmor)
bindLate('MageArmor', MageArmor)
