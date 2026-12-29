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
import type { Bundle } from '@/watabou/utils/Bundle'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Item } from '@/pixeldungeon/items/Item'

/** A key belongs to the depth it was made on, and opens only that floor's locks. */
export class Key extends Item {
  public static readonly TIME_TO_UNLOCK = 1

  public depth: number

  constructor() {
    super()
    this.useDef('items.keys.Key')
    this.depth = Dungeon.depth
  }

  private static readonly DEPTH = 'depth'

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(Key.DEPTH, this.depth)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.depth = bundle.getInt(Key.DEPTH)
  }

  public override isUpgradable(): boolean {
    return false
  }

  public override isIdentified(): boolean {
    return true
  }

  public override status(): string {
    return this.depth + '\u007F'
  }
}

registerClass('com.watabou.pixeldungeon.items.keys.Key', Key)

// Item's dependants reach Key through `late`; see late.ts.
bindLate('Key', Key)
