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

import { VisualRandom } from '@/watabou/utils/VisualRandom'
import { idiv } from '@/java/lang'
import { Emitter } from '@/watabou/noosa/particles/Emitter'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { DungeonTilemap } from '@/pixeldungeon/DungeonTilemap'
import type { Blob } from '@/pixeldungeon/actors/blobs/Blob'
import { Level } from '@/pixeldungeon/levels/Level'

/**
 * Emits a blob's particles over every visible cell the blob occupies.
 *
 * Upstream reads the map size off Blob; here that import is type-only, because
 * the scene builds these emitters and Blob is an Actor — a value import would
 * close the loop Actor -> Dungeon -> GameScene -> BlobEmitter -> Blob -> Actor
 * and run `class Blob extends Actor` before Actor existed.
 */
export class BlobEmitter extends Emitter {
  private blob: Blob

  constructor(blob: Blob) {
    super()

    this.blob = blob
    blob.use(this)
  }

  protected override emit(index: number): void {
    if (this.blob.volume <= 0) {
      return
    }

    const map = this.blob.cur
    const size = DungeonTilemap.SIZE

    for (let i = 0; i < Level.LENGTH; i++) {
      if (map[i] > 0 && Dungeon.visible[i]) {
        const x = ((i % Level.WIDTH) + VisualRandom.Float()) * size
        const y = (idiv(i, Level.WIDTH) + VisualRandom.Float()) * size
        this.factory.emit(this, index, x, y)
      }
    }
  }
}
