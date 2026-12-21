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

/** What the sad ghost asks for in his rose quest. */
export class DriedRose extends Item {
  constructor() {
    super()

    this.name = 'dried rose'
    this.image = ItemSpriteSheet.ROSE

    this.unique = true
  }

  public override isUpgradable(): boolean {
    return false
  }

  public override isIdentified(): boolean {
    return true
  }

  public override info(): string {
    return 'The rose has dried long ago, but it has kept all its petals somehow.'
  }
}

registerClass('com.watabou.pixeldungeon.items.quest.DriedRose', DriedRose)
bindLate('DriedRose', DriedRose)
