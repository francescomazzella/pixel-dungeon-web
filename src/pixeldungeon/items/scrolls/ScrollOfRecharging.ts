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
import { skipped } from '@/java/notPorted'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Assets } from '@/pixeldungeon/Assets'
import { Invisibility } from '@/pixeldungeon/actors/buffs/Invisibility'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { SpellSprite } from '@/pixeldungeon/effects/SpellSprite'
import { EnergyParticle } from '@/pixeldungeon/effects/particles/EnergyParticle'
import { Item } from '@/pixeldungeon/items/Item'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Scroll } from './Scroll'

export class ScrollOfRecharging extends Scroll {
  constructor() {
    super()
    this.name = 'Scroll of Recharging'
  }

  protected override doRead(): void {
    const user = Item.curUser as Hero

    // Upstream: `belongings.charge( true )`, the number of wands recharged.
    // No wands are ported, so there is never one to charge.
    skipped('ScrollOfRecharging Belongings.charge (needs wands)')
    const count = 0
    ScrollOfRecharging.charge(user)

    Sample.INSTANCE.play(Assets.SND_READ)
    Invisibility.dispel()

    if (count > 0) {
      GLog.i('a surge of energy courses through your pack, recharging your wand' + (count > 1 ? 's' : ''))
      SpellSprite.show(user, SpellSprite.CHARGE)
    } else {
      GLog.i('a surge of energy courses through your pack, but nothing happens')
    }
    this.setKnown()

    this.readAnimation()
  }

  public override desc(): string {
    return (
      'The raw magical power bound up in this parchment will, when released, ' +
      "recharge all of the reader's wands to full power."
    )
  }

  public static charge(hero: Hero): void {
    hero.sprite?.centerEmitter()?.burst(EnergyParticle.FACTORY, 15)
  }

  public override price(): number {
    return this.isKnown() ? 40 * this.quantity : super.price()
  }
}

registerClass('com.watabou.pixeldungeon.items.scrolls.ScrollOfRecharging', ScrollOfRecharging)
