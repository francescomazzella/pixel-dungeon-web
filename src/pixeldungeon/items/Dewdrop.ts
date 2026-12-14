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
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { Item } from '@/pixeldungeon/items/Item'
import { bindLate, optionalLate } from '@/pixeldungeon/late'
import { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'

/**
 * A drop of dew. Picked up it heals, unless there is room in the dew vial, in
 * which case it is stored instead.
 */
export class Dewdrop extends Item {
  private static readonly TXT_VALUE = '%+dHP'

  constructor() {
    super()

    this.name = 'dewdrop'
    this.image = ItemSpriteSheet.DEWDROP

    this.stackable = true
  }

  public override doPickUp(hero: Hero): boolean {
    // The vial is reached through `late`: it extends Item too, and importing
    // it here would close the cycle described in late.ts.
    const DewVial = optionalLate('DewVial')
    const vial = DewVial === null ? null : hero.belongings.getItem(DewVial)

    if (hero.HP < hero.HT || vial === null || vial.isFull()) {
      let value = 1 + idiv(Dungeon.depth - 1, 5)
      if (hero.heroClass === 'HUNTRESS') {
        value++
      }

      const effect = Math.min(hero.HT - hero.HP, value * this.getQuantity())
      if (effect > 0) {
        hero.HP += effect
        hero.sprite?.emitter()?.burst(Speck.factory(Speck.HEALING), 1)
        hero.sprite?.showStatus(CharSprite.POSITIVE, Dewdrop.TXT_VALUE, effect)
      }
    } else {
      vial.collectDew(this)
    }

    Sample.INSTANCE.play(Assets.SND_DEWDROP)
    hero.spendAndNext(Dewdrop.TIME_TO_PICK_UP)

    return true
  }

  public override info(): string {
    return 'A crystal clear dewdrop.'
  }
}

// Heap reaches it through `late`; see late.ts.
bindLate('Dewdrop', Dewdrop)

registerClass('com.watabou.pixeldungeon.items.Dewdrop', Dewdrop)
