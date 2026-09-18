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
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { MindVision } from '@/pixeldungeon/actors/buffs/MindVision'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Potion } from './Potion'

export class PotionOfMindVision extends Potion {
  constructor() {
    super()
    this.name = 'Potion of Mind Vision'
  }

  protected override apply(hero: Hero): void {
    this.setKnown()
    Buff.affectFor(hero, MindVision, MindVision.DURATION)
    Dungeon.observe()

    if (Dungeon.level.mobs.size > 0) {
      GLog.i("You can somehow feel the presence of other creatures' minds!")
    } else {
      GLog.i('You can somehow tell that you are alone on this level at the moment.')
    }
  }

  protected override isBeneficial(): boolean {
    return true
  }

  public override desc(): string {
    return (
      'After drinking this, your mind will become attuned to the psychic signature of distant creatures, ' +
      'enabling you to sense biological presences through walls. Also this potion will permit you to see ' +
      'through nearby walls and doors.'
    )
  }

  public override price(): number {
    return this.isKnown() ? 35 * this.getQuantity() : super.price()
  }
}

registerClass('com.watabou.pixeldungeon.items.potions.PotionOfMindVision', PotionOfMindVision)
