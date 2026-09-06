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

import { Keys, type Key } from '@/watabou/input/Keys'
import type { Listener } from '@/watabou/utils/Signal'
import { Camera } from './Camera'
import { Game } from './Game'
import { Group } from './Group'

export class Scene extends Group {
  private keyListener: Listener<Key> | null = null

  public create(): void {
    this.keyListener = {
      onSignal: (key: Key): void => {
        if (Game.instance !== null && key.pressed) {
          switch (key.code) {
            case Keys.BACK:
              this.onBackPressed()
              break
            case Keys.MENU:
              this.onMenuPressed()
              break
          }
        }
      },
    }
    Keys.event.add(this.keyListener)
  }

  public override destroy(): void {
    if (this.keyListener !== null) {
      Keys.event.remove(this.keyListener)
    }
    super.destroy()
  }

  public pause(): void {}

  public resume(): void {}

  public override update(): void {
    super.update()
  }

  public override getCamera(): Camera {
    return Camera.main
  }

  protected onBackPressed(): void {
    Game.instance.finish()
  }

  protected onMenuPressed(): void {}
}
