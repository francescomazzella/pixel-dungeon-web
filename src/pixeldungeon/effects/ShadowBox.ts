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

import { Texture } from '@/watabou/gl/Texture'
import { NinePatch } from '@/watabou/noosa/NinePatch'
import { Assets } from '@/pixeldungeon/Assets'

/** The soft shadow a window casts: a nine-patch drawn at 1/16 scale and stretched. */
export class ShadowBox extends NinePatch {
  public static readonly SIZE = 16

  constructor() {
    super(Assets.SHADOW, 0, 0, 0, 0, 1, 1, 1, 1)

    this.texture.filter(Texture.LINEAR, Texture.LINEAR)

    this.scale.set(ShadowBox.SIZE, ShadowBox.SIZE)
  }

  public override size(width: number, height: number): void {
    super.size(width / ShadowBox.SIZE, height / ShadowBox.SIZE)
  }

  public boxRect(x: number, y: number, width: number, height: number): void {
    this.x = x - ShadowBox.SIZE
    this.y = y - ShadowBox.SIZE
    this.size(width + ShadowBox.SIZE * 2, height + ShadowBox.SIZE * 2)
  }
}
