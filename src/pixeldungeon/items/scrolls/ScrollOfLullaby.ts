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
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Invisibility } from '@/pixeldungeon/actors/buffs/Invisibility'
import { Sleep } from '@/pixeldungeon/actors/buffs/Sleep'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { Mob } from '@/pixeldungeon/actors/mobs/Mob'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { Item } from '@/pixeldungeon/items/Item'
import { Level } from '@/pixeldungeon/levels/Level'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Scroll } from './Scroll'

export class ScrollOfLullaby extends Scroll {
  constructor() {
    super()
    this.name = 'Scroll of Lullaby'
  }

  protected override doRead(): void {
    const user = Item.curUser as Hero

    user.sprite?.centerEmitter()?.start(Speck.factory(Speck.NOTE), 0.3, 5)
    Sample.INSTANCE.play(Assets.SND_LULLABY)
    Invisibility.dispel()

    let count = 0
    let affected: Mob | null = null
    for (const mob of [...Dungeon.level.mobs]) {
      if (Level.fieldOfView[mob.pos]) {
        Buff.affect(mob, Sleep)
        if (mob.buff(Sleep) !== null) {
          affected = mob
          count++
        }
      }
    }

    switch (count) {
      case 0:
        GLog.i('The scroll utters a soothing melody.')
        break
      case 1:
        GLog.i('The scroll utters a soothing melody and the ' + (affected as Mob).name + ' falls asleep!')
        break
      default:
        GLog.i('The scroll utters a soothing melody and the monsters fall asleep!')
    }
    this.setKnown()

    this.readAnimation()
  }

  public override desc(): string {
    return (
      'A soothing melody will put all creatures in your field of view into a deep sleep, ' +
      'giving you a chance to flee or make a surprise attack on them.'
    )
  }

  public override price(): number {
    return this.isKnown() ? 50 * this.quantity : super.price()
  }
}

registerClass('com.watabou.pixeldungeon.items.scrolls.ScrollOfLullaby', ScrollOfLullaby)
