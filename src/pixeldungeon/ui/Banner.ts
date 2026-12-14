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
import type { TextureSource } from '@/watabou/gltextures/TextureCache'

type State = 'FADE_IN' | 'STATIC' | 'FADE_OUT'

/**
 * A full-screen placard that fades in, holds, then fades out and erases itself:
 * the GAME OVER and YOU WIN cards, and the chapter titles.
 *
 * Upstream's two constructors -- one copying an Image, one taking a texture --
 * become a single optional argument, since TypeScript has no overloading on
 * constructor shape. `Banner.of(sample)` keeps the copying form readable.
 */
export class Banner extends Image {
  private state: State = 'FADE_IN'

  private time = 0

  // Upstream's field is `color`; Visual already has a color() method, so the
  // field takes the longer name rather than shadowing it.
  private bannerColor = 0
  private fadeTime = 0
  private showTime = 0

  public constructor(tx?: TextureSource) {
    super(tx)
    this.setAlpha(0)
  }

  /** Upstream `Banner( Image sample )`. */
  public static of(sample: Image): Banner {
    const banner = new Banner()
    banner.copy(sample)
    banner.setAlpha(0)
    return banner
  }

  /**
   * Upstream has `show( color, fadeTime )` and `show( color, fadeTime, showTime )`,
   * the shorter one passing Float.MAX_VALUE -- a card that never leaves on its own.
   */
  public show(color: number, fadeTime: number, showTime = Number.MAX_VALUE): void {
    this.bannerColor = color
    this.fadeTime = fadeTime
    this.showTime = showTime

    this.state = 'FADE_IN'

    this.time = fadeTime
  }

  public override update(): void {
    super.update()

    this.time -= Game.elapsed
    if (this.time >= 0) {
      const p = this.time / this.fadeTime

      switch (this.state) {
        case 'FADE_IN':
          this.tintColor(this.bannerColor, p)
          this.setAlpha(1 - p)
          break
        case 'STATIC':
          break
        case 'FADE_OUT':
          this.setAlpha(p)
          break
      }
    } else {
      switch (this.state) {
        case 'FADE_IN':
          this.time = this.showTime
          this.state = 'STATIC'
          break
        case 'STATIC':
          this.time = this.fadeTime
          this.state = 'FADE_OUT'
          break
        case 'FADE_OUT':
          this.killAndErase()
          break
      }
    }
  }
}
