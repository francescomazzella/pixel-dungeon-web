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

import { toInt } from '@/java/lang'
import type { Plant } from '@/pixeldungeon/plants/Plant'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { PlantSprite } from '@/pixeldungeon/sprites/PlantSprite'
import { Window } from '@/pixeldungeon/ui/Window'
import { IconTitle } from './IconTitle'

const GAP = 2

const WIDTH = 120

/** What the examine tool says about a plant: its picture, name and what it does. */
export class WndInfoPlant extends Window {
  constructor(plant: Plant) {
    super()

    const titlebar = new IconTitle()
    titlebar.icon(new PlantSprite(plant.image))
    titlebar.label(plant.plantName)
    titlebar.setRect(0, 0, WIDTH, 0)
    this.add(titlebar)

    const info = PixelScene.createMultiline(null, 6)
    this.add(info)

    info.setText(plant.desc() ?? '')
    info.maxWidth = WIDTH
    info.measure()
    info.x = titlebar.left()
    info.y = titlebar.bottom() + GAP

    this.resize(WIDTH, toInt(info.y + info.getHeight()))
  }
}
