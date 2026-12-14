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
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Piranha } from '@/pixeldungeon/actors/mobs/Piranha'
import { Generator } from '@/pixeldungeon/items/Generator'
import type { Item } from '@/pixeldungeon/items/Item'
import { PotionOfInvisibility } from '@/pixeldungeon/items/potions/PotionOfInvisibility'
import { Level } from '../Level'
import type { Room } from '../Room'
import { Terrain } from '../Terrain'
import { Painter } from './Painter'

/**
 * A flooded room with the prize on a pedestal across it and three giant piranhas
 * in the water. The floor owes the hero a potion of invisibility.
 */
export class PoolPainter extends Painter {
  private static readonly NPIRANHAS = 3

  public static paint(level: Level, room: Room): void {
    Painter.fillRect(level, room, Terrain.WALL)
    Painter.fillInset(level, room, 1, Terrain.WATER)

    const door = room.entrance()
    door.setType('REGULAR')

    let x = -1
    let y = -1
    if (door.x === room.left) {
      x = room.right - 1
      y = room.top + idiv(room.height(), 2)
    } else if (door.x === room.right) {
      x = room.left + 1
      y = room.top + idiv(room.height(), 2)
    } else if (door.y === room.top) {
      x = room.left + idiv(room.width(), 2)
      y = room.bottom - 1
    } else if (door.y === room.bottom) {
      x = room.left + idiv(room.width(), 2)
      y = room.top + 1
    }

    const pos = x + y * Level.WIDTH
    level.drop(PoolPainter.prize(level), pos).type = Random.Int(3) === 0 ? 'CHEST' : 'HEAP'
    Painter.set(level, pos, Terrain.PEDESTAL)

    level.addItemToSpawn(new PotionOfInvisibility())

    for (let i = 0; i < PoolPainter.NPIRANHAS; i++) {
      const piranha = new Piranha()
      do {
        piranha.pos = room.random()
      } while (level.map[piranha.pos] !== Terrain.WATER || Actor.findChar(piranha.pos) !== null)
      level.mobs.add(piranha)
      Actor.occupyCell(piranha)
    }
  }

  /** Rolls five and keeps the most upgraded, unless the floor already owes one. */
  private static prize(level: Level): Item {
    const owed = level.itemToSpanAsPrize()
    if (owed !== null) {
      return owed
    }

    let prize = Generator.random(Random.oneOf('WEAPON', 'ARMOR'))

    for (let i = 0; i < 4; i++) {
      const another = Generator.random(Random.oneOf('WEAPON', 'ARMOR'))
      if (another.getLevel() > prize.getLevel()) {
        prize = another
      }
    }

    return prize
  }
}
