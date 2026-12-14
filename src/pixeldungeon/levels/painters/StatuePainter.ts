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

import { Actor } from '@/pixeldungeon/actors/Actor'
import { Statue } from '@/pixeldungeon/actors/mobs/Statue'
import { IronKey } from '@/pixeldungeon/items/keys/IronKey'
import { Level } from '../Level'
import type { Room } from '../Room'
import { Terrain } from '../Terrain'
import { Painter } from './Painter'

/**
 * A row of statues along the back wall of a locked room, one of which is alive
 * and holding an enchanted weapon it drops when it dies.
 */
export class StatuePainter extends Painter {
  public static paint(level: Level, room: Room): void {
    Painter.fillRect(level, room, Terrain.WALL)
    Painter.fillInset(level, room, 1, Terrain.EMPTY)

    const c = room.center()
    let cx = c.x
    let cy = c.y

    const door = room.entrance()

    door.setType('LOCKED')
    level.addItemToSpawn(new IronKey())

    if (door.x === room.left) {
      Painter.fill(level, room.right - 1, room.top + 1, 1, room.height() - 1, Terrain.STATUE)
      cx = room.right - 2
    } else if (door.x === room.right) {
      Painter.fill(level, room.left + 1, room.top + 1, 1, room.height() - 1, Terrain.STATUE)
      cx = room.left + 2
    } else if (door.y === room.top) {
      Painter.fill(level, room.left + 1, room.bottom - 1, room.width() - 1, 1, Terrain.STATUE)
      cy = room.bottom - 2
    } else if (door.y === room.bottom) {
      Painter.fill(level, room.left + 1, room.top + 1, room.width() - 1, 1, Terrain.STATUE)
      cy = room.top + 2
    }

    const statue = new Statue()
    statue.pos = cx + cy * Level.WIDTH
    level.mobs.add(statue)
    Actor.occupyCell(statue)
  }
}
