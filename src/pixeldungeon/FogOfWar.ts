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
import { bitmapFromARGB } from '@/java/bitmap'
import { Texture } from '@/watabou/gl/Texture'
import { SmartTexture } from '@/watabou/gltextures/SmartTexture'
import { TextureCache } from '@/watabou/gltextures/TextureCache'
import { Image } from '@/watabou/noosa/Image'
import { DungeonTilemap } from './DungeonTilemap'

/**
 * The fog over unseen cells: one texel per tile *corner*, stretched to the map
 * and sampled LINEAR, so the edge of vision is a soft gradient rather than a
 * hard grid. A corner is only clear when all four cells touching it are.
 */
export class FogOfWar extends Image {
  // Packed exactly as upstream writes them. Texture.pixelsInt reproduces the
  // little-endian upload, so MAPPED renders with red and blue swapped — dark
  // blue rather than brown — just as it does on a device.
  private static readonly VISIBLE = 0x00000000
  private static readonly VISITED = 0xcc111111
  private static readonly MAPPED = 0xcc442211
  private static readonly INVISIBLE = 0xff000000

  private fogPixels: Uint32Array | null = null

  private pWidth: number
  private pHeight: number

  private width2: number
  private height2: number

  constructor(mapWidth: number, mapHeight: number) {
    super()

    this.pWidth = mapWidth + 1
    this.pHeight = mapHeight + 1

    // Rounded up to powers of two, as GLES 2.0 required.
    this.width2 = 1
    while (this.width2 < this.pWidth) {
      this.width2 <<= 1
    }

    this.height2 = 1
    while (this.height2 < this.pHeight) {
      this.height2 <<= 1
    }

    const size = DungeonTilemap.SIZE
    this.width = this.width2 * size
    this.height = this.height2 * size

    this.setTexture(FogOfWar.fogTexture(this.width2, this.height2))

    this.scale.set(DungeonTilemap.SIZE, DungeonTilemap.SIZE)

    this.x = this.y = -size / 2
  }

  /** Upstream's inner FogTexture: a blank texture, filtered LINEAR. */
  private static fogTexture(width2: number, height2: number): SmartTexture {
    const tx = new SmartTexture(bitmapFromARGB(width2, height2, new Array<number>(width2 * height2).fill(0)))
    tx.filter(Texture.LINEAR, Texture.LINEAR)
    TextureCache.add('com.watabou.pixeldungeon.FogOfWar', tx)
    return tx
  }

  public updateVisibility(visible: boolean[], visited: boolean[], mapped: boolean[]): void {
    if (this.fogPixels === null) {
      this.fogPixels = new Uint32Array(this.width2 * this.height2).fill(FogOfWar.INVISIBLE)
    }

    const pixels = this.fogPixels
    const { pWidth, pHeight, width2 } = this
    const row = pWidth - 1

    for (let i = 1; i < pHeight - 1; i++) {
      let pos = row * i
      for (let j = 1; j < pWidth - 1; j++) {
        pos++
        let c = FogOfWar.INVISIBLE
        if (visible[pos] && visible[pos - row] && visible[pos - 1] && visible[pos - row - 1]) {
          c = FogOfWar.VISIBLE
        } else if (visited[pos] && visited[pos - row] && visited[pos - 1] && visited[pos - row - 1]) {
          c = FogOfWar.VISITED
        } else if (mapped[pos] && mapped[pos - row] && mapped[pos - 1] && mapped[pos - row - 1]) {
          c = FogOfWar.MAPPED
        }
        pixels[i * width2 + j] = c
      }
    }

    this.texture.pixelsInt(this.width2, this.height2, pixels)
  }
}
