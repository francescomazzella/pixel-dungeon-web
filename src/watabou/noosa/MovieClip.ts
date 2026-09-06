/*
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

import type { RectF } from '@/java/RectF'
import type { TextureSource } from '@/watabou/gltextures/TextureCache'
import { Game } from './Game'
import { Image } from './Image'
import type { FrameKey, TextureFilm } from './TextureFilm'

export class Animation {
  public delay: number
  public frames: RectF[] = []
  public looped: boolean

  constructor(fps: number, looped: boolean) {
    this.delay = 1 / fps
    this.looped = looped
  }

  /** Upstream `frames( RectF... )`. */
  public setFrames(frames: RectF[]): Animation {
    this.frames = frames
    return this
  }

  /** Upstream `frames( TextureFilm, Object... )`. */
  public framesFrom(film: TextureFilm, ...frames: FrameKey[]): Animation {
    this.frames = new Array<RectF>(frames.length)
    for (let i = 0; i < frames.length; i++) {
      const rect = film.get(frames[i])
      if (rect === undefined) {
        throw new Error(`Animation: no frame "${String(frames[i])}" in film`)
      }
      this.frames[i] = rect
    }
    return this
  }

  public clone(): Animation {
    return new Animation(Math.round(1 / this.delay), this.looped).setFrames(this.frames)
  }
}

export interface AnimationListener {
  onComplete(anim: Animation): void
}

/** An Image that steps through a list of frames on a timer. */
export class MovieClip extends Image {
  protected curAnim: Animation | null = null
  protected curFrame = 0
  protected frameTimer = 0
  protected finished = false

  public paused = false

  public listener: AnimationListener | null = null

  constructor(tx?: TextureSource) {
    super(tx)
  }

  public override update(): void {
    super.update()
    if (!this.paused) {
      this.updateAnimation()
    }
  }

  protected updateAnimation(): void {
    const curAnim = this.curAnim
    if (curAnim !== null && curAnim.delay > 0 && (curAnim.looped || !this.finished)) {
      const lastFrame = this.curFrame

      this.frameTimer += Game.elapsed
      while (this.frameTimer > curAnim.delay) {
        this.frameTimer -= curAnim.delay
        if (this.curFrame === curAnim.frames.length - 1) {
          if (curAnim.looped) {
            this.curFrame = 0
          }
          this.finished = true
          if (this.listener !== null) {
            this.listener.onComplete(curAnim)
            // This check can probably be removed
            if (this.curAnim === null) {
              return
            }
          }
        } else {
          this.curFrame++
        }
      }

      if (this.curFrame !== lastFrame) {
        this.frame(curAnim.frames[this.curFrame])
      }
    }
  }

  public play(anim: Animation | null, force = false): void {
    if (!force && this.curAnim !== null && this.curAnim === anim && (this.curAnim.looped || !this.finished)) {
      return
    }

    this.curAnim = anim
    this.curFrame = 0
    this.finished = false

    this.frameTimer = 0

    if (anim !== null) {
      this.frame(anim.frames[this.curFrame])
    }
  }
}
