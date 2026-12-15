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

import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { Icons } from './Icons'
import { RedButton } from './RedButton'

/** A RedButton with its label on the left and a tick box on the right. */
export class CheckBox extends RedButton {
  private isChecked = false

  constructor(label: string) {
    super(label)

    this.setIcon(Icons.get('UNCHECKED'))
  }

  protected override layout(): void {
    super.layout()

    let margin = (this.height - this.text.baseLine()) / 2

    this.text.x = PixelScene.align(PixelScene.uiCamera, this.x + margin)
    this.text.y = PixelScene.align(PixelScene.uiCamera, this.y + margin)

    if (this.icon !== null) {
      margin = (this.height - this.icon.height) / 2

      this.icon.x = PixelScene.align(PixelScene.uiCamera, this.x + this.width - margin - this.icon.width)
      this.icon.y = PixelScene.align(PixelScene.uiCamera, this.y + margin)
    }
  }

  /** Upstream overloads `checked()` to read and `checked(bool)` to write. */
  public checked(): boolean {
    return this.isChecked
  }

  public setChecked(value: boolean): void {
    if (this.isChecked !== value) {
      this.isChecked = value
      this.icon?.copy(Icons.get(this.isChecked ? 'CHECKED' : 'UNCHECKED'))
    }
  }

  protected override onClick(): void {
    super.onClick()
    this.setChecked(!this.isChecked)
  }
}
