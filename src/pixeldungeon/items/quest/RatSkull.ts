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

/** The fetid rat's skull: proof for the sad ghost that his killer is dead. */
export class RatSkull extends Item {
  constructor() {
    super()

    this.name = 'giant rat skull'
    this.image = ItemSpriteSheet.SKULL

    this.unique = true
  }

  public override isUpgradable(): boolean {
    return false
  }

  public override isIdentified(): boolean {
    return true
  }

  public override info(): string {
    return 'It could be a nice hunting trophy, but it smells too bad to place it on a wall.'
  }

  public override price(): number {
    return 100
  }
}

registerClass('com.watabou.pixeldungeon.items.quest.RatSkull', RatSkull)
bindLate('RatSkull', RatSkull)
