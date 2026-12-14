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
import type { Image } from '@/watabou/noosa/Image'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Button } from '@/watabou/noosa/ui/Button'
import { Assets } from '@/pixeldungeon/Assets'
import { PixelDungeon } from '@/pixeldungeon/PixelDungeon'
import { late } from '@/pixeldungeon/late'
import { Icons } from './Icons'

/** Top-right on every menu: back to the title, or out of the game from there. */
export class ExitButton extends Button {
  private image!: Image

  constructor() {
    super()

    this.width = this.image.width
    this.height = this.image.height
  }

  protected override createChildren(): void {
    super.createChildren()

    this.image = Icons.get('EXIT')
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
    // TitleScene comes through `late`: it sits above this button, which the
    // title itself puts on screen.
    const TitleScene = late.TitleScene
    if (Game.getScene() instanceof TitleScene) {
      Game.instance.finish()
    } else {
      PixelDungeon.switchNoFade(TitleScene)
    }
  }
}
