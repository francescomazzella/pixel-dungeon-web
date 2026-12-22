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
import { RatKing } from '@/pixeldungeon/actors/mobs/npcs/RatKing'
import { Generator } from '@/pixeldungeon/items/Generator'
import { Gold } from '@/pixeldungeon/items/Gold'
import type { Item } from '@/pixeldungeon/items/Item'
import { MissileWeapon } from '@/pixeldungeon/items/weapon/missiles/MissileWeapon'
import { Level } from '../Level'
import type { Room } from '../Room'
import { Terrain } from '../Terrain'
import { Painter } from './Painter'

/**
 * The rat king's hidden treasure room on Goo's floor: chests all round the
 * walls, mostly holding a little gold, one of them a mimic, and the king
 * asleep among them.
 */
export class RatKingPainter extends Painter {
  public static paint(level: Level, room: Room): void {
    Painter.fillRect(level, room, Terrain.WALL)
    Painter.fillInset(level, room, 1, Terrain.EMPTY_SP)

    const entrance = room.entrance()
    entrance.setType('HIDDEN')
    const door = entrance.x + entrance.y * Level.WIDTH

    for (let i = room.left + 1; i < room.right; i++) {
      RatKingPainter.addChest(level, (room.top + 1) * Level.WIDTH + i, door)
      RatKingPainter.addChest(level, (room.bottom - 1) * Level.WIDTH + i, door)
    }

    for (let i = room.top + 2; i < room.bottom - 1; i++) {
      RatKingPainter.addChest(level, i * Level.WIDTH + room.left + 1, door)
      RatKingPainter.addChest(level, i * Level.WIDTH + room.right - 1, door)
    }

    for (;;) {
      const chest = level.heaps.get(room.random())
      if (chest !== null) {
        chest.type = 'MIMIC'
        break
      }
    }

    const king = new RatKing()
    king.pos = room.random(1)
    level.mobs.add(king)
  }

  private static addChest(level: Level, pos: number, door: number): void {
    if (pos === door - 1 || pos === door + 1 || pos === door - Level.WIDTH || pos === door + Level.WIDTH) {
      return
    }

    let prize: Item
    switch (Random.Int(10)) {
      case 0:
        prize = Generator.random('WEAPON')
        if (prize instanceof MissileWeapon) {
          prize.setQuantity(1)
        } else {
          prize.degradeBy(Random.Int(3))
        }
        break
      case 1:
        prize = Generator.random('ARMOR').degradeBy(Random.Int(3))
        break
      default:
        prize = new Gold(Random.IntRange(1, 5))
        break
    }

    level.drop(prize, pos).type = 'CHEST'
  }
}
