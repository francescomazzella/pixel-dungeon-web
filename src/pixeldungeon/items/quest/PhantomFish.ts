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
import { Assets } from '@/pixeldungeon/Assets'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Invisibility } from '@/pixeldungeon/actors/buffs/Invisibility'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Item } from '@/pixeldungeon/items/Item'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { GLog } from '@/pixeldungeon/utils/GLog'

const AC_EAT = 'EAT'
const TIME_TO_EAT = 2

/**
 * What the wandmaker asks for in his fish quest. It can also be eaten, which
 * turns the eater invisible -- and loses the quest.
 */
export class PhantomFish extends Item {
  constructor() {
    super()

    this.name = 'phantom fish'
    this.image = ItemSpriteSheet.PHANTOM

    this.unique = true
  }

  public override actions(hero: Hero): string[] {
    const actions = super.actions(hero)
    actions.push(AC_EAT)
    return actions
  }

  public override execute(hero: Hero, action: string): void {
    if (action !== AC_EAT) {
      super.execute(hero, action)
      return
    }

    this.detach(hero.belongings.backpack)

    hero.sprite?.operate(hero.pos)
    hero.busy()
    Sample.INSTANCE.play(Assets.SND_EAT)
    Sample.INSTANCE.play(Assets.SND_MELD)

    GLog.i('You see your hands turn invisible!')
    Buff.affectFor(hero, Invisibility, Invisibility.DURATION)

    hero.spend(TIME_TO_EAT)
  }

  public override isUpgradable(): boolean {
    return false
  }

  public override isIdentified(): boolean {
    return true
  }

  public override info(): string {
    return (
      'You can barely see this tiny translucent fish in the air. ' +
      'In the water it becomes effectively invisible.'
    )
  }
}

registerClass('com.watabou.pixeldungeon.items.quest.PhantomFish', PhantomFish)
