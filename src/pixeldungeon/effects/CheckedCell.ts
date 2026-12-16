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

import { TextureCache } from '@/watabou/gltextures/TextureCache'
import { Game } from '@/watabou/noosa/Game'
import { Image } from '@/watabou/noosa/Image'
import { late } from '@/pixeldungeon/late'

/** The blue square that blinks over a cell the hero has just searched. */
export class CheckedCell extends Image {
  private fade = 0

  constructor(pos: number) {
    super(TextureCache.createSolid(0xff55aaff))

    this.origin.set(0.5, 0.5)

    // DungeonTilemap comes through `late`: it reaches GameScene.
    const tilemap = late.DungeonTilemap
    const p = tilemap.tileToWorld(pos).offset(tilemap.SIZE / 2, tilemap.SIZE / 2)
    this.x = p.x
    this.y = p.y

    this.fade = 0.8
  }

  public override update(): void {
    this.fade -= Game.elapsed
    if (this.fade > 0) {
      this.setAlpha(this.fade)
      // A one-pixel block scaled up to a tile, shrinking as it fades.
      const s = late.DungeonTilemap.SIZE * this.fade
      this.scale.set(s, s)
    } else {
      this.killAndErase()
    }
  }
}
