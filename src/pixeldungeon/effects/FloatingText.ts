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

import { BitmapText } from '@/watabou/noosa/BitmapText'
import { Camera } from '@/watabou/noosa/Camera'
import { Game } from '@/watabou/noosa/Game'
import { SparseArray } from '@/watabou/utils/SparseArray'
import { DungeonTilemap } from '@/pixeldungeon/DungeonTilemap'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { bindLate } from '@/pixeldungeon/late'

const LIFESPAN = 1
const DISTANCE = DungeonTilemap.SIZE

/**
 * The numbers that drift up off a wound, and the words that go with them.
 *
 * Several landing on one character in the same moment would overlap, so each
 * is pushed onto a stack keyed by that character and the ones already there
 * are shoved further up to make room.
 */
export class FloatingText extends BitmapText {
  private timeLeft = 0
  private key = -1
  private cameraZoom = -1

  private static stacks = new SparseArray<FloatingText[]>()

  constructor() {
    super()
    this.speed.y = -DISTANCE / LIFESPAN
  }

  public override update(): void {
    super.update()

    if (this.timeLeft > 0) {
      this.timeLeft -= Game.elapsed
      if (this.timeLeft <= 0) {
        this.kill()
      } else {
        // Solid for the first half of its life, then fading.
        const p = this.timeLeft / LIFESPAN
        this.setAlpha(p > 0.5 ? 1 : p * 2)
      }
    }
  }

  public override kill(): void {
    if (this.key !== -1) {
      const stack = FloatingText.stacks.get(this.key)
      if (stack !== null) {
        const i = stack.indexOf(this)
        if (i >= 0) {
          stack.splice(i, 1)
        }
      }
      this.key = -1
    }
    super.kill()
  }

  public override destroy(): void {
    this.kill()
    super.destroy()
  }

  public reset(x: number, y: number, text: string, color: number): void {
    this.revive()

    // The font is chosen per zoom, so a zoomed camera gets crisp glyphs.
    if (this.cameraZoom !== Camera.main.zoom) {
      this.cameraZoom = Camera.main.zoom
      PixelScene.chooseFont(9, this.cameraZoom)
      this.font = PixelScene.font
      this.scale.set(PixelScene.scale, PixelScene.scale)
    }

    this.setText(text)
    this.hardlightColor(color)
    this.measure()

    this.x = PixelScene.alignUI(x - this.getWidth() / 2)
    this.y = y - this.getHeight()

    this.timeLeft = LIFESPAN
  }

  public static show(x: number, y: number, text: string, color: number): void {
    GameScene.status()?.reset(x, y, text, color)
  }

  /** Upstream's four-argument `show` with a stacking key in the middle. */
  public static showKeyed(x: number, y: number, key: number, text: string, color: number): void {
    const txt = GameScene.status()
    if (txt === null) {
      return
    }
    txt.reset(x, y, text, color)
    FloatingText.push(txt, key)
  }

  private static push(txt: FloatingText, key: number): void {
    txt.key = key

    let stack = FloatingText.stacks.get(key)
    if (stack === null) {
      stack = []
      FloatingText.stacks.put(key, stack)
    }

    // Walk up the stack shoving anything that would overlap further up.
    if (stack.length > 0) {
      let below: FloatingText = txt
      let aboveIndex = stack.length - 1
      while (aboveIndex >= 0) {
        const above = stack[aboveIndex]
        if (above.y + above.getHeight() > below.y) {
          above.y = below.y - above.getHeight()
          below = above
          aboveIndex--
        } else {
          break
        }
      }
    }

    stack.push(txt)
  }
}

bindLate('FloatingText', FloatingText)
