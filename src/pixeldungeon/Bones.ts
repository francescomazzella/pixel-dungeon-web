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

import { readFile, writeFile, deleteFile } from '@/java/files'
import { idiv } from '@/java/lang'
import { Random } from '@/watabou/utils/Random'
import { Bundle } from '@/watabou/utils/Bundle'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Item } from '@/pixeldungeon/items/Item'
import { bindLate, late, optionalLate } from '@/pixeldungeon/late'

/**
 * What the last hero left behind.
 *
 * When a run ends, one of the dead hero's equipped items -- or his gold if he
 * had none -- is written to a file with the depth he died on. The next run to
 * reach that depth finds it in a tomb, cursed and knocked down a few levels,
 * and the file is spent.
 */
export class Bones {
  private constructor() {}

  private static readonly BONES_FILE = 'bones.dat'

  private static readonly LEVEL = 'level'
  private static readonly ITEM = 'item'

  private static depth = -1
  private static item: Item | null = null

  public static leave(): void {
    const hero = Dungeon.hero
    if (hero === null) {
      return
    }

    Bones.item = null
    switch (Random.Int(4)) {
      case 0:
        Bones.item = hero.belongings.weapon
        break
      case 1:
        Bones.item = hero.belongings.armor
        break
      case 2:
        Bones.item = hero.belongings.ring1
        break
      case 3:
        Bones.item = hero.belongings.ring2
        break
    }
    if (Bones.item === null) {
      // Gold comes through `late`: it extends Item, and Dungeon is on Item's
      // own import path, so importing it here closes that cycle.
      Bones.item = Dungeon.gold > 0 ? new late.Gold(Random.IntRange(1, Dungeon.gold)) : new late.Gold(1)
    }

    Bones.depth = Dungeon.depth

    const bundle = new Bundle()
    bundle.put(Bones.LEVEL, Bones.depth)
    bundle.put(Bones.ITEM, Bones.item)

    // Upstream swallows the IOException: failing to leave bones costs the next
    // run a trinket and nothing more.
    try {
      writeFile(Bones.BONES_FILE, Bundle.write(bundle))
    } catch {
      /* empty */
    }
  }

  public static get(): Item | null {
    if (Bones.depth === -1) {
      try {
        const bundle = Bundle.read(readFile(Bones.BONES_FILE))
        if (bundle === null) {
          return null
        }

        Bones.depth = bundle.getInt(Bones.LEVEL)
        Bones.item = bundle.get(Bones.ITEM) as Item | null

        return Bones.get()
      } catch {
        return null
      }
    }

    if (Bones.depth !== Dungeon.depth || Bones.item === null) {
      return null
    }

    deleteFile(Bones.BONES_FILE)
    Bones.depth = 0

    const item = Bones.item

    if (!item.stackable) {
      item.cursed = true
      item.cursedKnown = true
      if (item.isUpgradable()) {
        const lvl = idiv((Dungeon.depth - 1) * 3, 5) + 1
        if (lvl < item.getLevel()) {
          item.degradeBy(item.getLevel() - lvl)
        }
        item.levelKnown = false
      }
    }

    // Ring comes through `late` for the same reason as Gold above.
    const Ring = optionalLate('Ring')
    if (Ring !== null && item instanceof Ring) {
      item.syncGem()
    }

    return item
  }
}

bindLate('Bones', Bones)
