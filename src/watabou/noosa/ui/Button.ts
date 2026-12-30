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

import type { Touch } from '@/watabou/input/Touchscreen'
import { Game } from '../Game'
import { TouchArea } from '../TouchArea'
import { Component } from './Component'

/**
 * A Component with a TouchArea over it.
 *
 * Upstream builds the hot area as an anonymous subclass forwarding to the
 * Button's own handlers; here it is a named inner class doing the same, since
 * TypeScript cannot reference `Button.this` from an object literal's methods.
 */
export class Button extends Component {
  public static longClick = 1

  // No initializer: Component's constructor runs createChildren() before this
  // class's field initializers, which would reset the hot area to null. See
  // PORTING.md, "Fields assigned in createChildren".
  protected hotArea!: TouchArea

  protected pressed = false
  protected pressTime = 0

  protected processed = false

  protected override createChildren(): void {
    const button = this

    this.hotArea = new (class extends TouchArea {
      protected override onTouchDown(touch: Touch): void {
        button.pressed = true
        button.pressTime = 0
        button.processed = false
        button.onTouchDown()
      }

      protected override onTouchUp(touch: Touch): void {
        button.pressed = false
        button.onTouchUp()
      }

      protected override onClick(touch: Touch): void {
        if (!button.processed) {
          button.onClick()
        }
      }
    })(0, 0, 0, 0)

    this.add(this.hotArea)
  }

  public override update(): void {
    super.update()

    this.hotArea.active = this.visible

    if (this.pressed) {
      if ((this.pressTime += Game.elapsed) >= Button.longClick) {
        this.pressed = false
        if (this.onLongClick()) {
          this.hotArea.reset()
          this.processed = true
          this.onTouchUp()

          Game.vibrate(50)
        }
      }
    }
  }

  /** Presses the button as a tap would: for the keyboard and gamepad (WindowFocus). Web addition. */
  public press(): void {
    if (this.visible && this.hotArea.active) {
      this.onClick()
    }
  }

  protected onTouchDown(): void {}

  protected onTouchUp(): void {}

  protected onClick(): void {}

  protected onLongClick(): boolean {
    return false
  }

  protected override layout(): void {
    this.hotArea.x = this.x
    this.hotArea.y = this.y
    this.hotArea.width = this.width
    this.hotArea.height = this.height
  }
}
