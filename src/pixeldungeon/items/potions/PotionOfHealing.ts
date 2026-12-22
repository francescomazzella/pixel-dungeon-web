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

import { Speck } from '@/pixeldungeon/effects/Speck'
import { Weakness } from '@/pixeldungeon/actors/buffs/Weakness'
import { Poison } from '@/pixeldungeon/actors/buffs/Poison'
import { Cripple } from '@/pixeldungeon/actors/buffs/Cripple'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { bindLate } from '@/pixeldungeon/late'
import { skipped } from '@/java/notPorted'
import { registerClass } from '@/java/registry'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Potion } from './Potion'

export class PotionOfHealing extends Potion {
  constructor() {
    super()
    this.name = 'Potion of Healing'
  }

  protected override apply(_hero: Hero): void {
    this.setKnown()
    PotionOfHealing.heal(Dungeon.hero as Hero)
    GLog.p('Your wounds heal completely.')
  }

  public static heal(hero: Hero): void {
    hero.HP = hero.HT
    Buff.detachFrom(hero, Poison)
    Buff.detachFrom(hero, Cripple)
    Buff.detachFrom(hero, Weakness)
    skipped('PotionOfHealing.heal cures Bleeding (needs the Bleeding buff)')

    hero.sprite?.emitter()?.start(Speck.factory(Speck.HEALING), 0.4, 4)
  }

  protected override isBeneficial(): boolean {
    return true
  }

  public override desc(): string {
    return 'An elixir that will instantly return you to full health and cure poison.'
  }

  public override price(): number {
    return this.isKnown() ? 30 * this.getQuantity() : super.price()
  }
}

registerClass('com.watabou.pixeldungeon.items.potions.PotionOfHealing', PotionOfHealing)

// Level.drop reaches PotionOfHealing through `late`; see late.ts.
bindLate('PotionOfHealing', PotionOfHealing)
