/*
 * Pixel Dungeon
 * Copyright (C) 2012-2015 Oleg Dolya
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
import { Image } from '@/watabou/noosa/Image'
import { TextureFilm } from '@/watabou/noosa/TextureFilm'
import { Tilemap } from '@/watabou/noosa/Tilemap'
import { AlphaTweener } from '@/watabou/noosa/tweeners/AlphaTweener'
import type { Point } from '@/watabou/utils/Point'
import { PointF } from '@/watabou/utils/PointF'
import { Dungeon } from './Dungeon'
import { bindLate } from './late'
import { Level } from './levels/Level'

/** The level's terrain, drawn from its tileset at 16x16 per cell. */
export class DungeonTilemap extends Tilemap {
  public static readonly SIZE = 16

  private static instance: DungeonTilemap | null = null

  constructor() {
    const tilesTex = Dungeon.level.tilesTex()
    if (tilesTex === null) {
      throw new Error('DungeonTilemap: the current level has no tileset')
    }
    super(tilesTex, TextureFilm.grid(tilesTex, DungeonTilemap.SIZE, DungeonTilemap.SIZE))
    this.map(Dungeon.level.map, Level.WIDTH)

    DungeonTilemap.instance = this
  }

  public screenToTile(x: number, y: number): number {
    const camera = this.getCamera()
    if (camera === null) {
      return -1
    }
    const p: Point = camera
      .screenToCamera(x, y)
      .offsetPoint(this.point().negate())
      .invScale(DungeonTilemap.SIZE)
      .floor()
    return p.x >= 0 && p.x < Level.WIDTH && p.y >= 0 && p.y < Level.HEIGHT ? p.x + p.y * Level.WIDTH : -1
  }

  public override overlapsPoint(x: number, y: number): boolean {
    return true
  }

  /** Fades the old tile out over the new one, e.g. when a secret door is found. */
  public discover(pos: number, oldValue: number): void {
    const tile = DungeonTilemap.tile(oldValue)
    tile.setPoint(DungeonTilemap.tileToWorld(pos))

    // For bright mode
    tile.rm = tile.gm = tile.bm = this.rm
    tile.ra = tile.ga = tile.ba = this.ra
    this.parent?.add(tile)

    const fade = new (class extends AlphaTweener {
      protected override onComplete(): void {
        tile.killAndErase()
        this.killAndErase()
      }
    })(tile, 0, 0.6)
    this.parent?.add(fade)
  }

  public static tileToWorld(pos: number): PointF {
    return new PointF(pos % Level.WIDTH, idiv(pos, Level.WIDTH)).scale(DungeonTilemap.SIZE)
  }

  public static tileCenterToWorld(pos: number): PointF {
    return new PointF(
      ((pos % Level.WIDTH) + 0.5) * DungeonTilemap.SIZE,
      (idiv(pos, Level.WIDTH) + 0.5) * DungeonTilemap.SIZE,
    )
  }

  public static tile(index: number): Image {
    const instance = DungeonTilemap.instance
    if (instance === null) {
      throw new Error('DungeonTilemap.tile: no tilemap exists yet')
    }
    const img = new Image(instance.texture)
    const frame = instance.tileset.get(index)
    if (frame === undefined) {
      throw new Error(`DungeonTilemap.tile: no tile ${index} in the tileset`)
    }
    img.frame(frame)
    return img
  }

  public override overlapsScreenPoint(x: number, y: number): boolean {
    return true
  }
}

bindLate('DungeonTilemap', DungeonTilemap)
