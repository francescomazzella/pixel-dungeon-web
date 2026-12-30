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
import { Image } from '@/watabou/noosa/Image'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { DungeonTilemap } from '@/pixeldungeon/DungeonTilemap'
import { Level } from '@/pixeldungeon/levels/Level'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { Window } from '@/pixeldungeon/ui/Window'
import { IconTitle } from './IconTitle'
import { text } from '@/pixeldungeon/content/Strings'

/** What the examine tool says about a cell with nothing more interesting on it. */
export class WndInfoCell extends Window {
  private static readonly GAP = 2

  private static readonly WIDTH = 120

  private static get TXT_NOTHING(): string {
    return text('windows.WndInfoCell.TXT_NOTHING')
  }

  constructor(cell: number) {
    super()

    let tile = Dungeon.level.map[cell]
    if (Level.water[cell]) {
      tile = Terrain.WATER
    } else if (Level.pit[cell]) {
      tile = Terrain.CHASM
    }

    const titlebar = new IconTitle()
    const waterTex = Dungeon.level.waterTex()
    if (tile === Terrain.WATER && waterTex !== null) {
      const water = new Image(waterTex)
      water.frameRegion(0, 0, DungeonTilemap.SIZE, DungeonTilemap.SIZE)
      titlebar.icon(water)
    } else {
      titlebar.icon(DungeonTilemap.tile(tile))
    }
    titlebar.label(Dungeon.level.tileName(tile))
    titlebar.setRect(0, 0, WndInfoCell.WIDTH, 0)
    this.add(titlebar)

    const info = PixelScene.createMultiline(null, 6)
    this.add(info)

    let desc = Dungeon.level.tileDesc(tile)

    for (const blob of Dungeon.level.blobs.values()) {
      const blobDesc = blob.tileDesc()
      if (blob.cur[cell] > 0 && blobDesc !== null) {
        if (desc.length > 0) {
          desc += text('windows.WndInfoCell.constructor.part1')
        }
        desc += blobDesc
      }
    }

    info.setText(desc.length > 0 ? desc : WndInfoCell.TXT_NOTHING)
    info.maxWidth = WndInfoCell.WIDTH
    info.measure()
    info.x = titlebar.left()
    info.y = titlebar.bottom() + WndInfoCell.GAP

    this.resize(WndInfoCell.WIDTH, toInt(info.y + info.getHeight()))
  }
}
