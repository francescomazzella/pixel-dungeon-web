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

import { Random } from '@/watabou/utils/Random'
import { Generator } from '@/pixeldungeon/items/Generator'
import type { Item } from '@/pixeldungeon/items/Item'
import { PotionOfLiquidFlame } from '@/pixeldungeon/items/potions/PotionOfLiquidFlame'
import type { Level } from '../Level'
import type { Room } from '../Room'
import { Terrain } from '../Terrain'
import { Painter } from './Painter'

/**
 * Supplies behind a barricade. The floor owes the hero a potion of liquid flame
 * so that he can burn his way in.
 */
export class StoragePainter extends Painter {
  public static paint(level: Level, room: Room): void {
    const floor = Terrain.EMPTY_SP

    Painter.fillRect(level, room, Terrain.WALL)
    Painter.fillInset(level, room, 1, floor)

    const n = Random.IntRange(3, 4)
    for (let i = 0; i < n; i++) {
      let pos: number
      do {
        pos = room.random()
      } while (level.map[pos] !== floor)
      level.drop(StoragePainter.prize(level), pos)
    }

    room.entrance().setType('BARRICADE')
    level.addItemToSpawn(new PotionOfLiquidFlame())
  }

  private static prize(level: Level): Item {
    const prize = level.itemToSpanAsPrize()
    if (prize !== null) {
      return prize
    }

    return Generator.random(Random.oneOf('POTION', 'SCROLL', 'FOOD', 'GOLD', 'MISC'))
  }
}
