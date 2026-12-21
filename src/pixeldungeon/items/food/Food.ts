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

import { bindLate } from '@/pixeldungeon/late'
import { Badges } from '@/pixeldungeon/Badges'
import { skipped } from '@/java/notPorted'
import { registerClass } from '@/java/registry'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Assets } from '@/pixeldungeon/Assets'
import { Statistics } from '@/pixeldungeon/Statistics'
import { Hunger } from '@/pixeldungeon/actors/buffs/Hunger'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { SpellSprite } from '@/pixeldungeon/effects/SpellSprite'
import { Item } from '@/pixeldungeon/items/Item'
import { ScrollOfRecharging } from '@/pixeldungeon/items/scrolls/ScrollOfRecharging'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { GLog } from '@/pixeldungeon/utils/GLog'

/** A ration: the food every other food is a kind of. */
export class Food extends Item {
  private static readonly TIME_TO_EAT = 3

  public static readonly AC_EAT = 'EAT'

  public energy = Hunger.HUNGRY
  public message = 'That food tasted delicious!'

  constructor() {
    super()
    this.stackable = true
    this.name = 'ration of food'
    this.image = ItemSpriteSheet.RATION
  }

  public override actions(hero: Hero): string[] {
    const actions = super.actions(hero)
    actions.push(Food.AC_EAT)
    return actions
  }

  public override execute(hero: Hero, action: string = this.defaultAction): void {
    if (action === Food.AC_EAT) {
      this.detach(hero.belongings.backpack)

      ;(hero.buff(Hunger) as Hunger).satisfy(this.energy)
      GLog.i(this.message)

      switch (hero.heroClass) {
        case 'WARRIOR':
          if (hero.HP < hero.HT) {
            hero.HP = Math.min(hero.HP + 5, hero.HT)
            hero.sprite?.emitter()?.burst(Speck.factory(Speck.HEALING), 1)
          }
          break
        case 'MAGE':
          // Upstream: `belongings.charge( false )`; there are no wands to charge.
          skipped('Food.execute mage recharge (needs wands)')
          ScrollOfRecharging.charge(hero)
          break
        case 'ROGUE':
        case 'HUNTRESS':
          break
      }

      hero.sprite?.operate(hero.pos)
      hero.busy()
      SpellSprite.show(hero, SpellSprite.FOOD)
      Sample.INSTANCE.play(Assets.SND_EAT)

      hero.spend(Food.TIME_TO_EAT)

      Statistics.foodEaten++
      Badges.validateFoodEaten()
    } else {
      super.execute(hero, action)
    }
  }

  public override info(): string {
    return 'Nothing fancy here: dried meat, some biscuits - things like that.'
  }

  public override isUpgradable(): boolean {
    return false
  }

  public override isIdentified(): boolean {
    return true
  }

  public override price(): number {
    return 10 * this.quantity
  }
}

registerClass('com.watabou.pixeldungeon.items.food.Food', Food)

// Level.drop reaches Food through `late`; see late.ts.
bindLate('Food', Food)
