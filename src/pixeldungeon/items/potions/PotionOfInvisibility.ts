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

import { registerClass } from '@/java/registry'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { AlphaTweener } from '@/watabou/noosa/tweeners/AlphaTweener'
import { Assets } from '@/pixeldungeon/Assets'
import type { Char } from '@/pixeldungeon/actors/Char'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Invisibility } from '@/pixeldungeon/actors/buffs/Invisibility'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Potion } from './Potion'

export class PotionOfInvisibility extends Potion {
  private static readonly ALPHA = 0.4

  constructor() {
    super()
    this.name = 'Potion of Invisibility'
  }

  protected override apply(hero: Hero): void {
    this.setKnown()
    Buff.affectFor(hero, Invisibility, Invisibility.DURATION)
    GLog.i('You see your hands turn invisible!')
    Sample.INSTANCE.play(Assets.SND_MELD)
  }

  protected override isBeneficial(): boolean {
    return true
  }

  public override desc(): string {
    return (
      'Drinking this potion will render you temporarily invisible. While invisible, enemies will be unable to ' +
      "see you. Attacking an enemy, as well as using a wand or a scroll before enemy's eyes, will dispel the effect."
    )
  }

  public override price(): number {
    return this.isKnown() ? 40 * this.getQuantity() : super.price()
  }

  /** The fade a sprite takes on when it turns invisible. */
  public static melt(ch: Char): void {
    const sprite = ch.sprite
    if (sprite === null) {
      return
    }
    if (sprite.parent !== null) {
      sprite.parent.add(new AlphaTweener(sprite, PotionOfInvisibility.ALPHA, 0.4))
    } else {
      sprite.setAlpha(PotionOfInvisibility.ALPHA)
    }
  }
}

registerClass('com.watabou.pixeldungeon.items.potions.PotionOfInvisibility', PotionOfInvisibility)
