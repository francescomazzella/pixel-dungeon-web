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

import { Bleeding } from '@/pixeldungeon/actors/buffs/Bleeding'
import { Weakness } from '@/pixeldungeon/actors/buffs/Weakness'
import { Cripple } from '@/pixeldungeon/actors/buffs/Cripple'
import { idiv } from '@/java/lang'
import { skipped } from '@/java/notPorted'
import { registerClass } from '@/java/registry'
import { bindLate } from '@/pixeldungeon/late'
import { Random } from '@/watabou/utils/Random'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Hunger } from '@/pixeldungeon/actors/buffs/Hunger'
import { Invisibility } from '@/pixeldungeon/actors/buffs/Invisibility'
import { Poison } from '@/pixeldungeon/actors/buffs/Poison'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Food } from './Food'
import type { MysteryMeat } from './MysteryMeat'

/** Mystery meat that went through frost: and one time in five, a small blessing. */
export class FrozenCarpaccio extends Food {
  constructor() {
    super()
    this.name = 'frozen carpaccio'
    this.image = ItemSpriteSheet.CARPACCIO
    this.energy = Hunger.STARVING - Hunger.HUNGRY
  }

  public override execute(hero: Hero, action: string = this.defaultAction): void {
    super.execute(hero, action)

    if (action === Food.AC_EAT) {
      switch (Random.Int(5)) {
        case 0:
          GLog.i('You see your hands turn invisible!')
          Buff.affectFor(hero, Invisibility, Invisibility.DURATION)
          break
        case 1:
          GLog.i('You feel your skin hardens!')
          // Upstream: Barkskin at HT / 4; Barkskin is not ported.
          skipped('FrozenCarpaccio Barkskin')
          break
        case 2:
          GLog.i('Refreshing!')
          Buff.detachFrom(hero, Poison)
          Buff.detachFrom(hero, Cripple)
          Buff.detachFrom(hero, Weakness)
          Buff.detachFrom(hero, Bleeding)
          break
        case 3:
          GLog.i('You feel better!')
          if (hero.HP < hero.HT) {
            hero.HP = Math.min(hero.HP + idiv(hero.HT, 4), hero.HT)
            hero.sprite?.emitter()?.burst(Speck.factory(Speck.HEALING), 1)
          }
          break
      }
    }
  }

  public override info(): string {
    return (
      "It's a piece of frozen raw meat. The only way to eat it is " +
      "by cutting thin slices of it. And this way it's suprisingly good."
    )
  }

  public override price(): number {
    return 10 * this.quantity
  }

  public static cook(ingredient: MysteryMeat): Food {
    const result = new FrozenCarpaccio()
    result.quantity = ingredient.getQuantity()
    return result
  }
}

registerClass('com.watabou.pixeldungeon.items.food.FrozenCarpaccio', FrozenCarpaccio)

// Heap reaches this through `late`; see late.ts.
bindLate('FrozenCarpaccio', FrozenCarpaccio)
