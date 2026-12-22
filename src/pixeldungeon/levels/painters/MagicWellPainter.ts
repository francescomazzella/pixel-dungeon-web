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

import type { NoArgType } from '@/java/lang'
import { Random } from '@/watabou/utils/Random'
import { WaterOfAwareness } from '@/pixeldungeon/actors/blobs/WaterOfAwareness'
import { WaterOfHealth } from '@/pixeldungeon/actors/blobs/WaterOfHealth'
import { WaterOfTransmutation } from '@/pixeldungeon/actors/blobs/WaterOfTransmutation'
import type { WellWater } from '@/pixeldungeon/actors/blobs/WellWater'
import { Level } from '../Level'
import type { Room } from '../Room'
import { Terrain } from '../Terrain'
import { Painter } from './Painter'

const WATERS: NoArgType<WellWater>[] = [WaterOfAwareness, WaterOfHealth, WaterOfTransmutation]

/** A plain room with a well in the middle, of one of the three waters. */
export class MagicWellPainter extends Painter {
  public static paint(level: Level, room: Room): void {
    Painter.fillRect(level, room, Terrain.WALL)
    Painter.fillInset(level, room, 1, Terrain.EMPTY)

    const c = room.center()
    Painter.setXY(level, c.x, c.y, Terrain.WELL)

    const waterClass = Random.element(WATERS)

    let water = level.blobs.get(waterClass) as WellWater | undefined
    if (water === undefined) {
      water = new waterClass()
    }
    water.seed(c.x + Level.WIDTH * c.y, 1)
    level.blobs.set(waterClass, water)

    room.entrance().setType('REGULAR')
  }
}
