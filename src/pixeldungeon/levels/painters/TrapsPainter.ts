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
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Generator } from '@/pixeldungeon/items/Generator'
import type { Item } from '@/pixeldungeon/items/Item'
import { PotionOfLevitation } from '@/pixeldungeon/items/potions/PotionOfLevitation'
import { Level } from '../Level'
import type { Room } from '../Room'
import { Terrain } from '../Terrain'
import { Painter } from './Painter'

/**
 * A floor of one kind of trap — or of open chasm — with the prize on the far
 * side. The floor owes the hero a potion of levitation to cross it with.
 */
export class TrapsPainter extends Painter {
  public static paint(level: Level, room: Room): void {
    const traps = [
      Terrain.TOXIC_TRAP,
      Terrain.TOXIC_TRAP,
      Terrain.TOXIC_TRAP,
      Terrain.PARALYTIC_TRAP,
      Terrain.PARALYTIC_TRAP,
      !Dungeon.bossLevelAt(Dungeon.depth + 1) ? Terrain.CHASM : Terrain.SUMMONING_TRAP,
    ]
    Painter.fillRect(level, room, Terrain.WALL)
    Painter.fillInset(level, room, 1, Random.element(traps))

    const door = room.entrance()
    door.setType('REGULAR')

    const lastRow =
      level.map[room.left + 1 + (room.top + 1) * Level.WIDTH] === Terrain.CHASM
        ? Terrain.CHASM
        : Terrain.EMPTY

    let x = -1
    let y = -1
    if (door.x === room.left) {
      x = room.right - 1
      y = room.top + idiv(room.height(), 2)
      Painter.fill(level, x, room.top + 1, 1, room.height() - 1, lastRow)
    } else if (door.x === room.right) {
      x = room.left + 1
      y = room.top + idiv(room.height(), 2)
      Painter.fill(level, x, room.top + 1, 1, room.height() - 1, lastRow)
    } else if (door.y === room.top) {
      x = room.left + idiv(room.width(), 2)
      y = room.bottom - 1
      Painter.fill(level, room.left + 1, y, room.width() - 1, 1, lastRow)
    } else if (door.y === room.bottom) {
      x = room.left + idiv(room.width(), 2)
      y = room.top + 1
      Painter.fill(level, room.left + 1, y, room.width() - 1, 1, lastRow)
    }

    const pos = x + y * Level.WIDTH
    if (Random.Int(3) === 0) {
      if (lastRow === Terrain.CHASM) {
        Painter.set(level, pos, Terrain.EMPTY)
      }
      level.drop(TrapsPainter.prize(level), pos).type = 'CHEST'
    } else {
      Painter.set(level, pos, Terrain.PEDESTAL)
      level.drop(TrapsPainter.prize(level), pos)
    }

    level.addItemToSpawn(new PotionOfLevitation())
  }

  /** Rolls four and keeps the most upgraded, unless the floor already owes one. */
  private static prize(level: Level): Item {
    const owed = level.itemToSpanAsPrize()
    if (owed !== null) {
      return owed
    }

    let prize = Generator.random(Random.oneOf('WEAPON', 'ARMOR'))

    for (let i = 0; i < 3; i++) {
      const another = Generator.random(Random.oneOf('WEAPON', 'ARMOR'))
      if (another.getLevel() > prize.getLevel()) {
        prize = another
      }
    }

    return prize
  }
}
