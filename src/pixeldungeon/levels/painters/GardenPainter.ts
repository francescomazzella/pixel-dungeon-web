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
import { Foliage } from '@/pixeldungeon/actors/blobs/Foliage'
import { Honeypot } from '@/pixeldungeon/items/Honeypot'
import { Seed as SungrassSeed } from '@/pixeldungeon/plants/Sungrass'
import { Level } from '../Level'
import type { Room } from '../Room'
import { Terrain } from '../Terrain'
import { Painter } from './Painter'

/** A room of grass under shafts of light, with a honeypot or a sungrass bush or two. */
export class GardenPainter extends Painter {
  public static paint(level: Level, room: Room): void {
    Painter.fillRect(level, room, Terrain.WALL)
    Painter.fillInset(level, room, 1, Terrain.HIGH_GRASS)
    Painter.fillInset(level, room, 2, Terrain.GRASS)

    room.entrance().setType('REGULAR')

    if (Random.Int(2) === 0) {
      level.drop(new Honeypot(), room.random())
    } else {
      const bushes = Random.Int(5) === 0 ? 2 : 1
      for (let i = 0; i < bushes; i++) {
        const pos = room.random()
        Painter.set(level, pos, Terrain.GRASS)
        level.plant(new SungrassSeed(), pos)
      }
    }

    let light = level.blobs.get(Foliage) as Foliage | undefined
    if (light === undefined) {
      light = new Foliage()
    }
    for (let i = room.top + 1; i < room.bottom; i++) {
      for (let j = room.left + 1; j < room.right; j++) {
        light.seed(j + Level.WIDTH * i, 1)
      }
    }
    level.blobs.set(Foliage, light)
  }
}
