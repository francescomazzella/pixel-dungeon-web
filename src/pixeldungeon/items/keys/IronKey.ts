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
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Bag } from '@/pixeldungeon/items/bags/Bag'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Key } from './Key'

/** The common key: special rooms lock behind one. The status pane counts this floor's. */
export class IronKey extends Key {
  private static readonly TXT_FROM_DEPTH = 'iron key from depth %d'

  public static curDepthQuantity = 0

  constructor() {
    super()
    this.name = 'iron key'
    this.image = ItemSpriteSheet.IRON_KEY
  }

  public override collect(bag: Bag | null = null): boolean {
    const result = super.collect(bag)
    if (result && this.depth === Dungeon.depth && Dungeon.hero !== null) {
      Dungeon.hero.belongings.countIronKeys()
    }
    return result
  }

  public override onDetach(): void {
    if (this.depth === Dungeon.depth) {
      Dungeon.hero?.belongings.countIronKeys()
    }
  }

  public override toString(): string {
    return Utils.format(IronKey.TXT_FROM_DEPTH, this.depth)
  }

  public override info(): string {
    return (
      'The notches on this ancient iron key are well worn; its leather lanyard ' +
      'is battered by age. What door might it open?'
    )
  }
}

registerClass('com.watabou.pixeldungeon.items.keys.IronKey', IronKey)

// Item's dependants reach IronKey through `late`; see late.ts.
bindLate('IronKey', IronKey)
