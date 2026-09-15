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

/**
 * Upstream `Icons`, an enum with methods; here a string union plus statics, like
 * `HeroClass`. Upstream's `get( HeroClass )` overload folds into `get`, since the
 * four class icons share their class's name.
 */
export type Icon =
  | 'SKULL'
  | 'BUSY'
  | 'COMPASS'
  | 'PREFS'
  | 'WARNING'
  | 'TARGET'
  | 'WATA'
  | 'WARRIOR'
  | 'MAGE'
  | 'ROGUE'
  | 'HUNTRESS'
  | 'CLOSE'
  | 'DEPTH'
  | 'SLEEP'
  | 'ALERT'
  | 'SUPPORT'
  | 'SUPPORTED'
  | 'BACKPACK'
  | 'SEED_POUCH'
  | 'SCROLL_HOLDER'
  | 'WAND_HOLSTER'
  | 'KEYRING'
  | 'CHECKED'
  | 'UNCHECKED'
  | 'EXIT'
  | 'CHALLENGE_OFF'
  | 'CHALLENGE_ON'
  | 'RESUME'

/** Regions of `icons.png` as upstream's `uvRect( left, top, right, bottom )`. */
const REGIONS: Record<Icon, readonly [number, number, number, number]> = {
  SKULL: [0, 0, 8, 8],
  BUSY: [8, 0, 16, 8],
  COMPASS: [0, 8, 7, 13],
  PREFS: [30, 0, 46, 16],
  WARNING: [46, 0, 58, 12],
  TARGET: [0, 13, 16, 29],
  WATA: [30, 16, 45, 26],
  WARRIOR: [0, 29, 16, 45],
  MAGE: [16, 29, 32, 45],
  ROGUE: [32, 29, 48, 45],
  HUNTRESS: [48, 29, 64, 45],
  CLOSE: [0, 45, 13, 58],
  DEPTH: [45, 12, 54, 20],
  SLEEP: [13, 45, 22, 53],
  ALERT: [22, 45, 30, 53],
  SUPPORT: [30, 45, 46, 61],
  SUPPORTED: [46, 45, 62, 61],
  BACKPACK: [58, 0, 68, 10],
  SCROLL_HOLDER: [68, 0, 78, 10],
  SEED_POUCH: [78, 0, 88, 10],
  WAND_HOLSTER: [88, 0, 98, 10],
  KEYRING: [64, 29, 74, 39],
  CHECKED: [54, 12, 66, 24],
  UNCHECKED: [66, 12, 78, 24],
  EXIT: [98, 0, 114, 16],
  CHALLENGE_OFF: [78, 16, 102, 40],
  CHALLENGE_ON: [102, 16, 126, 40],
  RESUME: [114, 0, 126, 11],
}

export class Icons {
  private constructor() {}

  public static get(type: Icon): Image {
    const icon = new Image(Assets.ICONS)
    const [left, top, right, bottom] = REGIONS[type]
    icon.frame(icon.texture.uvRect(left, top, right, bottom))
    return icon
  }
}
