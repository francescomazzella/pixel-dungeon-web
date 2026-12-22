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

import { Dungeon } from '@/pixeldungeon/Dungeon'
import { SacrificialFire } from '@/pixeldungeon/actors/blobs/SacrificialFire'
import { Level } from '../Level'
import type { Room } from '../Room'
import { Terrain } from '../Terrain'
import { Painter } from './Painter'

/**
 * A pedestal ringed with embers, burning with sacrificial fire, reached by a
 * path across a chasm -- or across tall grass on the floor above a boss, where
 * a chasm would drop the hero into the boss's lair.
 */
export class AltarPainter extends Painter {
  public static paint(level: Level, room: Room): void {
    Painter.fillRect(level, room, Terrain.WALL)
    Painter.fillInset(
      level,
      room,
      1,
      Dungeon.bossLevelAt(Dungeon.depth + 1) ? Terrain.HIGH_GRASS : Terrain.CHASM,
    )

    const c = room.center()
    const door = room.entrance()
    if (door.x === room.left || door.x === room.right) {
      const p = Painter.drawInside(level, room, door, Math.abs(door.x - c.x) - 2, Terrain.EMPTY_SP)
      for (; p.y !== c.y; p.y += p.y < c.y ? +1 : -1) {
        Painter.setPoint(level, p, Terrain.EMPTY_SP)
      }
    } else {
      const p = Painter.drawInside(level, room, door, Math.abs(door.y - c.y) - 2, Terrain.EMPTY_SP)
      for (; p.x !== c.x; p.x += p.x < c.x ? +1 : -1) {
        Painter.setPoint(level, p, Terrain.EMPTY_SP)
      }
    }

    Painter.fill(level, c.x - 1, c.y - 1, 3, 3, Terrain.EMBERS)
    Painter.setPoint(level, c, Terrain.PEDESTAL)

    let fire = level.blobs.get(SacrificialFire) as SacrificialFire | undefined
    if (fire === undefined) {
      fire = new SacrificialFire()
    }
    fire.seed(c.x + c.y * Level.WIDTH, 5 + Dungeon.depth * 5)
    level.blobs.set(SacrificialFire, fire)

    door.setType('EMPTY')
  }
}
