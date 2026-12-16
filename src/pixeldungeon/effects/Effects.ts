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

import { Image } from '@/watabou/noosa/Image'
import { Assets } from '@/pixeldungeon/Assets'

/** The four shapes packed into effects.png. */
export type EffectType = 'RIPPLE' | 'LIGHTNING' | 'WOUND' | 'RAY'

/** Hands out one frame of the shared effects sheet. */
export class Effects {
  private constructor() {}

  public static get(type: EffectType): Image {
    const icon = new Image(Assets.EFFECTS)
    const texture = icon.texture

    if (texture !== null) {
      switch (type) {
        case 'RIPPLE':
          icon.frame(texture.uvRect(0, 0, 16, 16))
          break
        case 'LIGHTNING':
          icon.frame(texture.uvRect(16, 0, 32, 8))
          break
        case 'WOUND':
          icon.frame(texture.uvRect(16, 8, 32, 16))
          break
        case 'RAY':
          icon.frame(texture.uvRect(16, 16, 32, 24))
          break
      }
    }

    return icon
  }
}
