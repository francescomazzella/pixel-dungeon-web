/*
 * Pixel Dungeon
 * Copyright (C) 2012-2015 Oleg Dolya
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
import { bindLate } from '@/pixeldungeon/late'
import type { Item } from '@/pixeldungeon/items/Item'
import { Key } from '@/pixeldungeon/items/keys/Key'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { Bag } from './Bag'

/** Every hero starts with one; keys go into it instead of the backpack. */
export class Keyring extends Bag {
  constructor() {
    super()
    this.name = 'key ring'
    this.image = ItemSpriteSheet.KEYRING

    this.size = 12
  }

  public override grab(item: Item): boolean {
    return item instanceof Key
  }

  public override price(): number {
    return 50
  }

  public override info(): string {
    return (
      'This is a copper key ring, that lets you keep all your keys ' +
      'separately from the rest of your belongings.'
    )
  }
}

registerClass('com.watabou.pixeldungeon.items.bags.Keyring', Keyring)

// Item's dependants reach Keyring through `late`; see late.ts.
bindLate('Keyring', Keyring)
