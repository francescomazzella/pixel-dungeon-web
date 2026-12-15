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

import type { Image } from '@/watabou/noosa/Image'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Button } from '@/watabou/noosa/ui/Button'
import { Game } from '@/watabou/noosa/Game'
import { WndSettings } from '@/pixeldungeon/windows/WndSettings'
import { Assets } from '@/pixeldungeon/Assets'
import { Icons } from './Icons'

/** The cogwheel. Upstream opens WndSettings, which is not ported. */
export class PrefsButton extends Button {
  private image!: Image

  constructor() {
    super()

    this.width = this.image.width
    this.height = this.image.height
  }

  protected override createChildren(): void {
    super.createChildren()

    this.image = Icons.get('PREFS')
    this.add(this.image)
  }

  protected override layout(): void {
    super.layout()

    this.image.x = this.x
    this.image.y = this.y
  }

  protected override onTouchDown(): void {
    this.image.brightness(1.5)
    Sample.INSTANCE.play(Assets.SND_CLICK)
  }

  protected override onTouchUp(): void {
    this.image.resetColor()
  }

  protected override onClick(): void {
    // From the title there is no run to zoom, so the out-of-game shape.
    Game.getScene()?.add(new WndSettings(false))
  }
}
