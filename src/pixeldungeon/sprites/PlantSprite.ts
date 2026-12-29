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

import { Game } from '@/watabou/noosa/Game'
import { Image } from '@/watabou/noosa/Image'
import { TextureFilm } from '@/watabou/noosa/TextureFilm'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { DungeonTilemap } from '@/pixeldungeon/DungeonTilemap'
import { Level } from '@/pixeldungeon/levels/Level'
import { idiv } from '@/java/lang'
import { registerClass } from '@/java/registry'

type State = 'GROWING' | 'NORMAL' | 'WITHERING'

/**
 * The shape PlantSprite needs of a plant. Spelled out rather than imported:
 * Plant imports this sprite, so a type import back would be a cycle in the
 * source even though types are erased, and the real Plant satisfies it.
 */
interface PlantLike {
  image: number
  pos: number
}

/** A plant on the floor: it springs up when couched and fades out when withered. */
export class PlantSprite extends Image {
  private static readonly DELAY = 0.2

  private state: State = 'NORMAL'
  private time = 0

  private static frames: TextureFilm | null = null

  private pos = -1

  constructor(image?: number) {
    super(Assets.PLANTS)

    if (PlantSprite.frames === null) {
      PlantSprite.frames = TextureFilm.grid(this.texture, 16, 16)
    }

    this.origin.set(8, 12)

    if (image !== undefined) {
      this.resetImage(image)
    }
  }

  /**
   * Upstream overloads `reset` on Plant and on int. The two do different things
   * -- one places and grows, one only swaps the frame -- so they keep separate
   * names here.
   */
  public reset(plant: PlantLike): void {
    this.revive()

    this.resetImage(plant.image)
    this.setAlpha(1)

    this.pos = plant.pos
    this.x = (this.pos % Level.WIDTH) * DungeonTilemap.SIZE
    this.y = idiv(this.pos, Level.WIDTH) * DungeonTilemap.SIZE

    this.state = 'GROWING'
    this.time = PlantSprite.DELAY
  }

  public resetImage(image: number): void {
    const frame = PlantSprite.frames!.get(image)
    if (frame !== undefined) {
      this.frame(frame)
    }
  }

  public override update(): void {
    super.update()

    this.visible = this.pos === -1 || Dungeon.visible[this.pos]

    switch (this.state) {
      case 'GROWING':
        this.time -= Game.elapsed
        if (this.time <= 0) {
          this.state = 'NORMAL'
          this.scale.set(1, 1)
        } else {
          this.scale.set(1 - this.time / PlantSprite.DELAY, 1 - this.time / PlantSprite.DELAY)
        }
        break
      case 'WITHERING':
        this.time -= Game.elapsed
        if (this.time <= 0) {
          super.kill()
        } else {
          this.setAlpha(this.time / PlantSprite.DELAY)
        }
        break
      default:
        break
    }
  }

  /** Not a real death: it fades first, and `update` finishes the job. */
  public override kill(): void {
    this.state = 'WITHERING'
    this.time = PlantSprite.DELAY
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.PlantSprite', PlantSprite)
