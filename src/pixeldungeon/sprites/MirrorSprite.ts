/*
 * Pixel Dungeon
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

import { Animation } from '@/watabou/noosa/MovieClip'
import { TextureFilm } from '@/watabou/noosa/TextureFilm'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Char } from '@/pixeldungeon/actors/Char'
import { late } from '@/pixeldungeon/late'
import { HeroSprite } from './HeroSprite'
import { MobSprite } from './MobSprite'
import { registerClass } from '@/java/registry'

const FRAME_WIDTH = 12
const FRAME_HEIGHT = 15

/** The hero's own sheet, at whatever armour tier the image was made from. */
export class MirrorSprite extends MobSprite {
  constructor() {
    super()

    this.setTexture(late.HeroClasses.spritesheet(Dungeon.hero?.heroClass ?? 'WARRIOR'))
    this.updateArmor(0)
    this.idle()
  }

  public override link(ch: Char): void {
    super.link(ch)
    this.updateArmor((ch as unknown as { tier: number }).tier)
  }

  public updateArmor(tier: number): void {
    const film = TextureFilm.sub(HeroSprite.tiers(), tier, FRAME_WIDTH, FRAME_HEIGHT)

    this.idleAnim = new Animation(1, true).framesFrom(film, 0, 0, 0, 1, 0, 0, 1, 1)
    this.runAnim = new Animation(20, true).framesFrom(film, 2, 3, 4, 5, 6, 7)
    this.dieAnim = new Animation(20, false).framesFrom(film, 0)
    this.attackAnim = new Animation(15, false).framesFrom(film, 13, 14, 15, 0)

    this.idle()
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.MirrorSprite', MirrorSprite)
