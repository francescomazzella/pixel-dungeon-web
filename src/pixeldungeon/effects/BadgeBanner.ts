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
import type { TextureFilm } from '@/watabou/noosa/TextureFilm'
import { TextureFilm as Film } from '@/watabou/noosa/TextureFilm'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { PointF } from '@/watabou/utils/PointF'
import { Assets } from '@/pixeldungeon/Assets'
import { bindLate } from '@/pixeldungeon/late'
import { Speck } from '@/pixeldungeon/effects/Speck'

type State = 'FADE_IN' | 'STATIC' | 'FADE_OUT'

const DEFAULT_SCALE = 3

const FADE_IN_TIME = 0.2
const STATIC_TIME = 1
const FADE_OUT_TIME = 1.0

/**
 * The badge that swells out of the middle of the screen when one is earned,
 * holds for a second, and fades.
 *
 * `highlight` puts a single star on the badge's brightest point; the offsets
 * are hand-measured per badge upstream and are copied verbatim.
 */
export class BadgeBanner extends Image {
  private state: State = 'FADE_IN'

  private index: number
  // Upstream's field is `time`; Image has no such member, but the name is kept
  // distinct from Emitter's for the same reason MagicMissile's was renamed.
  private bannerTime: number

  private static atlas: TextureFilm | null = null

  private static current: BadgeBanner | null = null

  private constructor(index: number) {
    super(Assets.BADGES)

    BadgeBanner.atlas ??= Film.grid(this.texture, 16, 16)

    this.index = index

    const frame = BadgeBanner.atlas.get(index)
    if (frame !== undefined) {
      this.frame(frame)
    }
    this.origin.set(this.width / 2, this.height / 2)

    this.setAlpha(0)
    this.scale.set(2 * DEFAULT_SCALE, 2 * DEFAULT_SCALE)

    this.state = 'FADE_IN'
    this.bannerTime = FADE_IN_TIME

    Sample.INSTANCE.play(Assets.SND_BADGE)
  }

  public override update(): void {
    super.update()

    this.bannerTime -= Game.elapsed
    if (this.bannerTime >= 0) {
      switch (this.state) {
        case 'FADE_IN': {
          const p = this.bannerTime / FADE_IN_TIME
          this.scale.set((1 + p) * DEFAULT_SCALE, (1 + p) * DEFAULT_SCALE)
          this.setAlpha(1 - p)
          break
        }
        case 'STATIC':
          break
        case 'FADE_OUT':
          this.setAlpha(this.bannerTime / FADE_OUT_TIME)
          break
      }
    } else {
      switch (this.state) {
        case 'FADE_IN':
          this.bannerTime = STATIC_TIME
          this.state = 'STATIC'
          this.scale.set(DEFAULT_SCALE, DEFAULT_SCALE)
          this.setAlpha(1)
          BadgeBanner.highlight(this, this.index)
          break
        case 'STATIC':
          this.bannerTime = FADE_OUT_TIME
          this.state = 'FADE_OUT'
          break
        case 'FADE_OUT':
          this.killAndErase()
          break
      }
    }
  }

  public override kill(): void {
    if (BadgeBanner.current === this) {
      BadgeBanner.current = null
    }
    super.kill()
  }

  /**
   * Where the star goes on each badge, measured by hand upstream.
   *
   * Java's fall-through `case` labels become one table here: a run of indices
   * sharing an offset is a run of identical rows. Index 19 is absent upstream
   * too, so it takes the 0,0 default.
   */
  private static readonly HIGHLIGHTS: Readonly<Record<number, readonly [number, number]>> = {
    0: [7, 3],
    1: [7, 3],
    2: [7, 3],
    3: [7, 3],
    4: [6, 5],
    5: [6, 5],
    6: [6, 5],
    7: [6, 5],
    8: [6, 3],
    9: [6, 3],
    10: [6, 3],
    11: [6, 3],
    12: [7, 4],
    13: [7, 4],
    14: [7, 4],
    15: [7, 4],
    16: [6, 3],
    17: [5, 4],
    18: [7, 3],
    20: [7, 3],
    21: [7, 3],
    22: [6, 4],
    23: [4, 5],
    24: [6, 4],
    25: [6, 5],
    26: [5, 5],
    27: [6, 4],
    28: [3, 5],
    29: [5, 4],
    30: [5, 4],
    31: [5, 5],
    32: [7, 4],
    33: [7, 4],
    34: [6, 4],
    35: [6, 4],
    36: [6, 5],
    37: [4, 4],
    38: [5, 5],
    39: [5, 4],
    40: [5, 4],
    41: [5, 4],
    42: [5, 4],
    43: [5, 4],
    44: [5, 5],
    45: [5, 5],
    46: [5, 5],
    47: [5, 5],
    48: [7, 4],
    49: [7, 4],
    50: [7, 4],
    51: [7, 4],
    52: [4, 4],
    53: [4, 4],
    54: [4, 4],
    55: [4, 4],
    56: [3, 7],
    57: [4, 5],
    58: [6, 4],
    59: [7, 4],
    60: [4, 4],
    61: [4, 4],
    62: [4, 4],
    63: [4, 4],
  }

  public static highlight(image: Image, index: number): void {
    const p = new PointF()

    const offset = BadgeBanner.HIGHLIGHTS[index]
    if (offset !== undefined) {
      p.offset(offset[0], offset[1])
    }

    p.x *= image.scale.x
    p.y *= image.scale.y
    p.offset(-image.origin.x * (image.scale.x - 1), -image.origin.y * (image.scale.y - 1))
    p.offsetPoint(image.point())

    const star = new Speck()
    star.reset(0, p.x, p.y, Speck.DISCOVER)
    star.camera = image.getCamera()
    image.parent?.add(star)
  }

  public static show(image: number): BadgeBanner {
    BadgeBanner.current?.killAndErase()
    BadgeBanner.current = new BadgeBanner(image)
    return BadgeBanner.current
  }

  /** A plain still of one badge, for the lists and the badge window. */
  public static image(index: number): Image {
    const image = new Image(Assets.BADGES)
    BadgeBanner.atlas ??= Film.grid(image.texture, 16, 16)
    const frame = BadgeBanner.atlas.get(index)
    if (frame !== undefined) {
      image.frame(frame)
    }
    return image
  }
}

bindLate('BadgeBanner', BadgeBanner)
