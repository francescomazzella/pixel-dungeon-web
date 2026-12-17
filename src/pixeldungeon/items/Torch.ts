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
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Light } from '@/pixeldungeon/actors/buffs/Light'
import { FlameParticle } from '@/pixeldungeon/effects/particles/FlameParticle'
import { Item } from '@/pixeldungeon/items/Item'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'

const AC_LIGHT = 'LIGHT'
const TIME_TO_LIGHT = 1

/** Burns for a while and lights the way; the Halls hand one out on arrival. */
export class Torch extends Item {
  constructor() {
    super()

    this.name = 'torch'
    this.image = ItemSpriteSheet.TORCH

    this.stackable = true
    this.defaultAction = AC_LIGHT
  }

  public override actions(hero: Hero): string[] {
    const actions = super.actions(hero)
    actions.push(AC_LIGHT)
    return actions
  }

  public override execute(hero: Hero, action: string): void {
    if (action !== AC_LIGHT) {
      super.execute(hero, action)
      return
    }

    hero.spend(TIME_TO_LIGHT)
    hero.busy()

    hero.sprite?.operate(hero.pos)

    this.detach(hero.belongings.backpack)

    Buff.affectFor(hero, Light, Light.DURATION)

    hero.sprite?.centerEmitter()?.start(FlameParticle.FACTORY, 0.2, 3)
  }

  public override isUpgradable(): boolean {
    return false
  }

  public override isIdentified(): boolean {
    return true
  }

  public override price(): number {
    return 10 * this.getQuantity()
  }

  public override info(): string {
    return "It's an indispensable item in The Demon Halls, which are notorious for their poor ambient lighting."
  }
}

registerClass('com.watabou.pixeldungeon.items.Torch', Torch)
