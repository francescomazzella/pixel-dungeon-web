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
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'

/** Dropped by the monks or golems the imp wants dead: proof of each kill. */
export class DwarfToken extends Item {
  constructor() {
    super()

    this.name = 'dwarf token'
    this.image = ItemSpriteSheet.TOKEN

    this.stackable = true
    this.unique = true
  }

  public override isUpgradable(): boolean {
    return false
  }

  public override isIdentified(): boolean {
    return true
  }

  public override info(): string {
    return (
      'Many dwarves and some of their larger creations carry these small pieces of metal of unknown purpose. ' +
      'Maybe they are jewelry or maybe some kind of ID. Dwarves are strange folk.'
    )
  }

  public override price(): number {
    return this.quantity * 100
  }
}

registerClass('com.watabou.pixeldungeon.items.quest.DwarfToken', DwarfToken)
