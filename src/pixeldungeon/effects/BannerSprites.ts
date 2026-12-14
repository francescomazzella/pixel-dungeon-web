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

export const BANNER_TYPES = [
  'PIXEL_DUNGEON',
  'BOSS_SLAIN',
  'GAME_OVER',
  'SELECT_YOUR_HERO',
  'PIXEL_DUNGEON_SIGNS',
] as const

/**
 * Upstream this is an inner enum, `BannerSprites.Type`. Per this port's
 * convention a Java enum of plain constants becomes a string union.
 */
export type BannerType = (typeof BANNER_TYPES)[number]

/** Each banner is one strip of banners.png, stacked top to bottom. */
const REGIONS: Record<BannerType, [number, number, number, number]> = {
  PIXEL_DUNGEON: [0, 0, 128, 70],
  BOSS_SLAIN: [0, 70, 128, 105],
  GAME_OVER: [0, 105, 128, 140],
  SELECT_YOUR_HERO: [0, 140, 128, 161],
  PIXEL_DUNGEON_SIGNS: [0, 161, 128, 218],
}

export class BannerSprites {
  private constructor() {}

  public static get(type: BannerType): Image {
    const icon = new Image(Assets.BANNERS)
    const [left, top, right, bottom] = REGIONS[type]
    icon.frame(icon.texture.uvRect(left, top, right, bottom))
    return icon
  }
}
