/*
 * Pixel Dungeon Web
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

import { ColorBlock } from '@/watabou/noosa/ColorBlock'
import { Group } from '@/watabou/noosa/Group'
import { Button } from '@/watabou/noosa/ui/Button'
import { ScrollPane } from './ScrollPane'

/**
 * Moving between a window's buttons without a pointer: the arrows (or a
 * gamepad's d-pad) outline the nearest button that way, Enter, Space or the
 * pad's A presses it. Web addition (PORTING.md, "Quality of life"):
 * upstream's windows are touch only. Buttons inside a scroll pane are left
 * out; they sit under a camera of their own.
 */
export class WindowFocus {
  /** ARGB, as ColorBlock takes it. */
  private static readonly COLOR = 0xffffff44

  private focused: Button | null = null
  private readonly frame: ColorBlock[]

  constructor(
    private readonly root: Group,
    layer: Group,
  ) {
    this.frame = [0, 1, 2, 3].map(() => {
      const line = new ColorBlock(1, 1, WindowFocus.COLOR)
      line.visible = false
      layer.add(line)
      return line
    })
  }

  /** The buttons that can be pressed now, in reading order. */
  public buttons(): Button[] {
    const found: Button[] = []
    const walk = (group: Group): void => {
      for (const g of group.children()) {
        if (g === null || !g.exists || !g.visible || g instanceof ScrollPane) {
          continue
        }
        if (g instanceof Button) {
          if (g.getWidth() > 0 && g.getHeight() > 0) {
            found.push(g)
          }
        } else if (g instanceof Group) {
          walk(g)
        }
      }
    }
    walk(this.root)
    return found.sort((a, b) => a.top() - b.top() || a.left() - b.left())
  }

  public current(): Button | null {
    return this.focused
  }

  /**
   * Outlines the nearest button in the direction (`dx`, `dy`), or the first
   * one if none is outlined yet. False if there is none to go to.
   */
  public move(dx: number, dy: number): boolean {
    const buttons = this.buttons()
    if (this.focused === null || !buttons.includes(this.focused)) {
      return this.focus(buttons[0] ?? null)
    }
    const from = this.focused
    const fx = from.centerX()
    const fy = from.centerY()
    let best: Button | null = null
    let bestScore = Infinity
    for (const b of buttons) {
      if (b === from) {
        continue
      }
      const ox = b.centerX() - fx
      const oy = b.centerY() - fy
      const along = ox * dx + oy * dy
      if (along <= 0) {
        continue
      }
      // Straight on beats off to the side.
      const across = Math.abs(ox * dy - oy * dx)
      const score = along + across * 2
      if (score < bestScore) {
        bestScore = score
        best = b
      }
    }
    return best === null ? false : this.focus(best)
  }

  /** Presses the outlined button. False if none is. */
  public press(): boolean {
    if (this.focused === null || !this.buttons().includes(this.focused)) {
      return false
    }
    this.focused.press()
    return true
  }

  private focus(b: Button | null): boolean {
    this.focused = b
    const [top, bottom, left, right] = this.frame as [ColorBlock, ColorBlock, ColorBlock, ColorBlock]
    for (const line of this.frame) {
      line.visible = b !== null
    }
    if (b === null) {
      return false
    }
    const x = b.left() - 1
    const y = b.top() - 1
    const w = b.getWidth() + 2
    const h = b.getHeight() + 2
    top.x = x
    top.y = y
    top.size(w, 1)
    bottom.x = x
    bottom.y = y + h - 1
    bottom.size(w, 1)
    left.x = x
    left.y = y
    left.size(1, h)
    right.x = x + w - 1
    right.y = y
    right.size(1, h)
    return true
  }
}
