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
import { Terror } from '@/pixeldungeon/actors/buffs/Terror'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { Mob } from '@/pixeldungeon/actors/mobs/Mob'
import { Flare } from '@/pixeldungeon/effects/Flare'
import { Item } from '@/pixeldungeon/items/Item'
import { Level } from '@/pixeldungeon/levels/Level'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Scroll } from './Scroll'

export class ScrollOfTerror extends Scroll {
  constructor() {
    super()
    this.name = 'Scroll of Terror'
  }

  protected override doRead(): void {
    const user = Item.curUser as Hero

    if (user.sprite !== null) {
      new Flare(5, 32).flareColor(0xff0000, true).show(user.sprite, 2)
    }
    Sample.INSTANCE.play(Assets.SND_READ)
    Invisibility.dispel()

    let count = 0
    let affected: Mob | null = null
    for (const mob of [...Dungeon.level.mobs]) {
      if (Level.fieldOfView[mob.pos]) {
        ;(Buff.affectFor(mob, Terror, Terror.DURATION) as Terror).object = user.id()

        count++
        affected = mob
      }
    }

    switch (count) {
      case 0:
        GLog.i('The scroll emits a brilliant flash of red light')
        break
      case 1:
        GLog.i(
          'The scroll emits a brilliant flash of red light and the ' + (affected as Mob).name + ' flees!',
        )
        break
      default:
        GLog.i('The scroll emits a brilliant flash of red light and the monsters flee!')
    }
    this.setKnown()

    this.readAnimation()
  }

  public override desc(): string {
    return (
      'A flash of red light will overwhelm all creatures in your field of view with terror, ' +
      'and they will turn and flee. Attacking a fleeing enemy will dispel the effect.'
    )
  }

  public override price(): number {
    return this.isKnown() ? 50 * this.quantity : super.price()
  }
}

registerClass('com.watabou.pixeldungeon.items.scrolls.ScrollOfTerror', ScrollOfTerror)
