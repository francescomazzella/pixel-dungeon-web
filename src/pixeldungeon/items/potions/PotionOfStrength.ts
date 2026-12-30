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

import { Badges } from '@/pixeldungeon/Badges'
import { skipped } from '@/java/notPorted'
import { registerClass } from '@/java/registry'
import { bindLate } from '@/pixeldungeon/late'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Potion } from './Potion'
import { text } from '@/pixeldungeon/content/Strings'

export class PotionOfStrength extends Potion {
  constructor() {
    super()
    this.useDef('items.potions.PotionOfStrength')
  }

  protected override apply(hero: Hero): void {
    this.setKnown()

    hero.STR++
    hero.sprite?.showStatus(CharSprite.POSITIVE, text('items.potions.PotionOfStrength.apply.status1'))
    GLog.p(text('items.potions.PotionOfStrength.apply.log1'))

    Badges.validateStrengthAttained()
  }

  protected override isBeneficial(): boolean {
    return true
  }

  public override price(): number {
    return this.isKnown() ? 100 * this.getQuantity() : super.price()
  }
}

registerClass('com.watabou.pixeldungeon.items.potions.PotionOfStrength', PotionOfStrength)

// Level queues this on a quota through `late`; see late.ts.
bindLate('PotionOfStrength', PotionOfStrength)
