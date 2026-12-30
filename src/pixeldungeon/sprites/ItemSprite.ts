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
import { Speck } from '@/pixeldungeon/effects/Speck'
import { idiv } from '@/java/lang'
import { TextureCache } from '@/watabou/gltextures/TextureCache'
import { getPixel, pixelsOf } from '@/java/bitmap'
import { Game } from '@/watabou/noosa/Game'
import { MovieClip } from '@/watabou/noosa/MovieClip'
import { TextureFilm } from '@/watabou/noosa/TextureFilm'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { PointF } from '@/watabou/utils/PointF'
import type { RectF } from '@/java/RectF'
import { Assets } from '@/pixeldungeon/Assets'
import { late } from '@/pixeldungeon/late'
import type { Heap } from '@/pixeldungeon/items/Heap'
import type { Item } from '@/pixeldungeon/items/Item'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { ItemSpriteSheet } from './ItemSpriteSheet'
import { registerClass } from '@/java/registry'

/** Upstream `ItemSprite.Glowing`: the pulsing tint an item shows on the floor. */
export class Glowing {
  public static readonly WHITE = new Glowing(0xffffff, 0.6)

  public color: number
  public red: number
  public green: number
  public blue: number
  public period: number

  constructor(color: number, period = 1) {
    this.color = color

    this.red = (color >> 16) / 255
    this.green = ((color >> 8) & 0xff) / 255
    this.blue = (color & 0xff) / 255

    this.period = period
  }
}

/**
 * An item lying on the floor: the heap's top item, its drop arc, and its glow.
 *
 * This is a sprite base class, so like `CharSprite` it imports nothing from the
 * game logic and reaches `Level`, `Dungeon`, `DungeonTilemap` and `GameScene`
 * through `@/pixeldungeon/late` at call time (PORTING.md, "A base class must not
 * import its subclass").
 */
export class ItemSprite extends MovieClip {
  public static readonly SIZE = 16

  private static readonly DROP_INTERVAL = 0.4

  protected static film: TextureFilm | null = null

  public heap: Heap | null = null

  private glowingState: Glowing | null = null
  private phase = 0
  private glowUp = false

  private dropInterval = 0

  /**
   * Upstream has three constructors: no-arg, `( Item )` and `( int, Glowing )`.
   * An item is turned into its image by the caller.
   */
  constructor(image: number = ItemSpriteSheet.SMTH, glowing: Glowing | null = null) {
    super(Assets.ITEMS)

    ItemSprite.film ??= TextureFilm.grid(this.texture, ItemSprite.SIZE, ItemSprite.SIZE)

    this.view(image, glowing)
  }

  public static of(item: Item): ItemSprite {
    return new ItemSprite(item.getImage(), item.glowing())
  }

  public originToCenter(): void {
    this.origin.set(ItemSprite.SIZE / 2, ItemSprite.SIZE / 2)
  }

  /** Upstream `link()` and `link( Heap )` in one; the no-arg form relinks `heap`. */
  public link(heap: Heap | null = this.heap): void {
    if (heap === null) {
      return
    }

    this.heap = heap
    this.view(heap.image(), heap.glowing())
    this.place(heap.pos)
  }

  public override revive(): void {
    super.revive()

    this.speed.set(0, 0)
    this.acc.set(0, 0)
    this.dropInterval = 0

    this.heap = null
  }

  public worldToCamera(cell: number): PointF {
    const csize = late.DungeonTilemap.SIZE

    return new PointF(
      (cell % late.Level.WIDTH) * csize + (csize - ItemSprite.SIZE) * 0.5,
      idiv(cell, late.Level.WIDTH) * csize + (csize - ItemSprite.SIZE) * 0.5,
    )
  }

  public place(p: number): void {
    this.setPoint(this.worldToCamera(p))
  }

  /** Upstream `drop()` and `drop( int from )` in one: `from` arcs it in from there. */
  public drop(from?: number): void {
    const heap = this.heap
    if (heap === null || heap.isEmpty()) {
      return
    }

    if (from !== undefined && heap.pos !== from) {
      const px = this.x
      const py = this.y

      this.drop()
      this.place(from)

      this.speed.offset((px - this.x) / ItemSprite.DROP_INTERVAL, (py - this.y) / ItemSprite.DROP_INTERVAL)
      return
    }

    this.dropInterval = ItemSprite.DROP_INTERVAL

    this.speed.set(0, -100)
    this.acc.set(0, (-this.speed.y / ItemSprite.DROP_INTERVAL) * 2)

    // Gold lands with a scatter of coins and their chink. Gold and the cell
    // emitter come through `late`: both reach back to the sprites.
    if (this.visible && heap.peek() instanceof late.Gold) {
      late.CellEmitter.center(heap.pos)?.burst(Speck.factory(Speck.COIN), 5)
      Sample.INSTANCE.play(Assets.SND_GOLD, 1, 1, VisualRandom.FloatRange(0.9, 1.1))
    }
  }

  public view(image: number, glowing: Glowing | null): ItemSprite {
    this.frame((ItemSprite.film as TextureFilm).get(image) as RectF)
    this.glowingState = glowing
    if (glowing === null) {
      this.resetColor()
    }
    return this
  }

  public override update(): void {
    super.update()

    const heap = this.heap
    this.visible = heap === null || late.Dungeon.visible[heap.pos]

    if (this.dropInterval > 0 && (this.dropInterval -= Game.elapsed) <= 0 && heap !== null) {
      this.speed.set(0, 0)
      this.acc.set(0, 0)
      this.place(heap.pos)

      if (this.visible) {
        let water = late.Level.water[heap.pos]

        if (water) {
          late.GameScene.ripple(heap.pos)
        } else {
          const cell = late.Dungeon.level.map[heap.pos]
          water = cell === Terrain.WELL || cell === Terrain.ALCHEMY
        }

        // Upstream keeps quiet for gold, which has its own coin sound.
        Sample.INSTANCE.play(water ? Assets.SND_WATER : Assets.SND_STEP, 0.8, 0.8, 1.2)
      }
    }

    const glowing = this.glowingState
    if (this.visible && glowing !== null) {
      if (this.glowUp && (this.phase += Game.elapsed) > glowing.period) {
        this.glowUp = false
        this.phase = glowing.period
      } else if (!this.glowUp && (this.phase -= Game.elapsed) < 0) {
        this.glowUp = true
        this.phase = 0
      }

      const value = (this.phase / glowing.period) * 0.6

      this.rm = this.gm = this.bm = 1 - value
      this.ra = glowing.red * value
      this.ga = glowing.green * value
      this.ba = glowing.blue * value
    }
  }

  /** The colour of one pixel of an item's icon; used to tint its particles. */
  public static pick(index: number, x: number, y: number): number {
    const pixels = pixelsOf(TextureCache.getBitmap(Assets.ITEMS))
    const rows = idiv(pixels.width, ItemSprite.SIZE)
    const row = idiv(index, rows)
    const col = index % rows
    return getPixel(pixels, col * ItemSprite.SIZE + x, row * ItemSprite.SIZE + y)
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.ItemSprite', ItemSprite)
