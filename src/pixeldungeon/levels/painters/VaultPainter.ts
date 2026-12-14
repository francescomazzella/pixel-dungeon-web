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

import { idiv } from '@/java/lang'
import { Random } from '@/watabou/utils/Random'
import { Generator } from '@/pixeldungeon/items/Generator'
import type { Item } from '@/pixeldungeon/items/Item'
import { GoldenKey } from '@/pixeldungeon/items/keys/GoldenKey'
import { IronKey } from '@/pixeldungeon/items/keys/IronKey'
import { Level } from '../Level'
import type { Room } from '../Room'
import { Terrain } from '../Terrain'
import { Painter } from './Painter'

/**
 * A locked room holding one real prize: in a locked chest, in a pair of crystal
 * chests, or on a pedestal in the open. Costs an iron key to enter and, for the
 * chests, a golden key to open.
 */
export class VaultPainter extends Painter {
  public static paint(level: Level, room: Room): void {
    Painter.fillRect(level, room, Terrain.WALL)
    Painter.fillInset(level, room, 1, Terrain.EMPTY_SP)
    Painter.fillInset(level, room, 2, Terrain.EMPTY)

    const cx = idiv(room.left + room.right, 2)
    const cy = idiv(room.top + room.bottom, 2)
    const c = cx + cy * Level.WIDTH

    switch (Random.Int(3)) {
      case 0:
        level.drop(VaultPainter.prize(level), c).type = 'LOCKED_CHEST'
        level.addItemToSpawn(new GoldenKey())
        break

      case 1: {
        let i1: Item
        let i2: Item
        do {
          i1 = VaultPainter.prize(level)
          i2 = VaultPainter.prize(level)
        } while (i1.constructor === i2.constructor)
        level.drop(i1, c).type = 'CRYSTAL_CHEST'
        level.drop(i2, c + Level.NEIGHBOURS8[Random.Int(8)]).type = 'CRYSTAL_CHEST'
        level.addItemToSpawn(new GoldenKey())
        break
      }

      case 2:
        level.drop(VaultPainter.prize(level), c)
        Painter.set(level, c, Terrain.PEDESTAL)
        break
    }

    room.entrance().setType('LOCKED')
    level.addItemToSpawn(new IronKey())
  }

  /**
   * Upstream rolls a wand or a ring. Neither package is ported, so Generator
   * substitutes a category that is — see Generator.random.
   */
  private static prize(_level: Level): Item {
    return Generator.random(Random.oneOf('WAND', 'RING'))
  }
}
