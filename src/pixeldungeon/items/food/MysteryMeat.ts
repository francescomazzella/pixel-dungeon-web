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

import { skipped } from '@/java/notPorted'
import { registerClass } from '@/java/registry'
import { bindLate } from '@/pixeldungeon/late'
import { Random } from '@/watabou/utils/Random'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Burning } from '@/pixeldungeon/actors/buffs/Burning'
import { Hunger } from '@/pixeldungeon/actors/buffs/Hunger'
import { Paralysis } from '@/pixeldungeon/actors/buffs/Paralysis'
import { Poison } from '@/pixeldungeon/actors/buffs/Poison'
import { Roots } from '@/pixeldungeon/actors/buffs/Roots'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Food } from './Food'

/** Raw meat off a monster: filling, and one time in five something worse. */
export class MysteryMeat extends Food {
  constructor() {
    super()
    this.name = 'mystery meat'
    this.image = ItemSpriteSheet.MEAT
    this.energy = Hunger.STARVING - Hunger.HUNGRY
    this.message = 'That food tasted... strange.'
  }

  public override execute(hero: Hero, action: string = this.defaultAction): void {
    super.execute(hero, action)

    if (action === Food.AC_EAT) {
      switch (Random.Int(5)) {
        case 0:
          GLog.w("Oh it's hot!")
          Buff.affect(hero, Burning)?.reignite(hero)
          break
        case 1:
          GLog.w("You can't feel your legs!")
          Buff.prolong(hero, Roots, Paralysis.duration(hero))
          break
        case 2:
          GLog.w('You are not feeling well.')
          // A float upstream, so no integer division here.
          Buff.affect(hero, Poison)?.set((Poison.durationFactor(hero) * hero.HT) / 5)
          break
        case 3:
          GLog.w('You are stuffed.')
          // Upstream: Slow for Slow.duration( hero ); Slow is not ported.
          skipped('MysteryMeat Slow')
          break
      }
    }
  }

  public override info(): string {
    return 'Eat at your own risk!'
  }

  public override price(): number {
    return 5 * this.quantity
  }
}

registerClass('com.watabou.pixeldungeon.items.food.MysteryMeat', MysteryMeat)

// Heap reaches this through `late`; see late.ts.
bindLate('MysteryMeat', MysteryMeat)
