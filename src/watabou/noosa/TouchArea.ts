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

import { Touchscreen, type Touch } from '@/watabou/input/Touchscreen'
import type { Listener } from '@/watabou/utils/Signal'
import { toInt } from '@/java/lang'
import { Visual } from './Visual'

/** An invisible rectangle that claims touches landing inside its target. */
export class TouchArea extends Visual implements Listener<Touch | null> {
  // Its target can be toucharea itself
  public target: Visual

  protected touch: Touch | null = null

  /**
   * Upstream has two constructors: `TouchArea( Visual target )`, which tracks
   * another visual's bounds, and `TouchArea( x, y, width, height )`, which is
   * its own invisible target. TypeScript allows one, so it takes either form.
   */
  constructor(xOrTarget: number | Visual, y = 0, width = 0, height = 0) {
    super(
      typeof xOrTarget === 'number' ? xOrTarget : 0,
      typeof xOrTarget === 'number' ? y : 0,
      typeof xOrTarget === 'number' ? width : 0,
      typeof xOrTarget === 'number' ? height : 0,
    )

    if (typeof xOrTarget === 'number') {
      this.target = this
      this.visible = false
    } else {
      this.target = xOrTarget
    }

    Touchscreen.event.add(this)
  }

  /** Upstream `TouchArea( Visual target )`. */
  public static forTarget(target: Visual): TouchArea {
    return new TouchArea(target)
  }

  public onSignal(touch: Touch | null): void {
    if (!this.isActive()) {
      return
    }

    const hit = touch !== null && this.target.overlapsScreenPoint(toInt(touch.start.x), toInt(touch.start.y))

    if (hit) {
      Touchscreen.event.cancel()

      if (touch.down) {
        if (this.touch === null) {
          this.touch = touch
        }
        this.onTouchDown(touch)
      } else {
        this.onTouchUp(touch)

        if (this.touch === touch) {
          this.touch = null
          this.onClick(touch)
        }
      }
    } else {
      if (touch === null && this.touch !== null) {
        this.onDrag(this.touch)
      } else if (this.touch !== null && touch !== null && !touch.down) {
        this.onTouchUp(touch)
        this.touch = null
      }
    }
  }

  protected onTouchDown(touch: Touch): void {}

  protected onTouchUp(touch: Touch): void {}

  protected onClick(touch: Touch): void {}

  protected onDrag(touch: Touch): void {}

  public reset(): void {
    this.touch = null
  }

  public override destroy(): void {
    Touchscreen.event.remove(this)
    super.destroy()
  }
}
