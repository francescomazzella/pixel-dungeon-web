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
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Generator } from '@/pixeldungeon/items/Generator'
import { late } from '@/pixeldungeon/late'
import type { Level } from '../Level'
import type { Room } from '../Room'
import { Terrain } from '../Terrain'
import { Painter } from './Painter'

/**
 * The troll's forge: a ring of fire traps round a floor with two pieces of
 * gear lying on it, and the troll himself somewhere inside.
 */
export class BlacksmithPainter extends Painter {
  public static paint(level: Level, room: Room): void {
    Painter.fillRect(level, room, Terrain.WALL)
    Painter.fillInset(level, room, 1, Terrain.FIRE_TRAP)
    Painter.fillInset(level, room, 2, Terrain.EMPTY_SP)

    for (let i = 0; i < 2; i++) {
      let pos: number
      do {
        pos = room.random()
      } while (level.map[pos] !== Terrain.EMPTY_SP)
      level.drop(Generator.random(Random.oneOf('ARMOR', 'WEAPON')), pos)
    }

    // Every way in is a plain doorway with a cleared path through the traps.
    for (const door of room.connected.values()) {
      if (door === null) {
        continue
      }
      door.setType('UNLOCKED')
      Painter.drawInside(level, room, door, 1, Terrain.EMPTY)
    }

    // Blacksmith comes through `late`: Room imports the painters, and the
    // npcs import Mob, which reaches back to the levels.
    const npc = new late.Blacksmith()
    do {
      npc.pos = room.random(1)
    } while (level.heaps.get(npc.pos) !== null)
    level.mobs.add(npc)
    Actor.occupyCell(npc)
  }
}
