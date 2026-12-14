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
import { Item } from '@/pixeldungeon/items/Item'
import { bindLate } from '@/pixeldungeon/late'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'

/**
 * Carrying one of these turns death into an offer: spend the ankh and come
 * back on the same floor, or decline and let the run end. Hero.die checks the
 * pack for it before anything else is settled.
 */
export class Ankh extends Item {
  constructor() {
    super()

    this.name = 'Ankh'
    this.image = ItemSpriteSheet.ANKH

    this.stackable = true
  }

  public override isUpgradable(): boolean {
    return false
  }

  public override isIdentified(): boolean {
    return true
  }

  public override info(): string {
    return (
      'The ancient symbol of immortality grants an ability to return to life after death. ' +
      'Upon resurrection all non-equipped items are lost.'
    )
  }

  public override price(): number {
    return 50 * this.getQuantity()
  }
}

bindLate('Ankh', Ankh)
registerClass('com.watabou.pixeldungeon.items.Ankh', Ankh)
