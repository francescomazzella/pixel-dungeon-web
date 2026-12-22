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

import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Weakness } from '@/pixeldungeon/actors/buffs/Weakness'
import { registerClass } from '@/java/registry'
import { bindLate } from '@/pixeldungeon/late'
import { skipped } from '@/java/notPorted'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Assets } from '@/pixeldungeon/Assets'
import { Invisibility } from '@/pixeldungeon/actors/buffs/Invisibility'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Flare } from '@/pixeldungeon/effects/Flare'
import { ShadowParticle } from '@/pixeldungeon/effects/particles/ShadowParticle'
import { Item } from '@/pixeldungeon/items/Item'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Scroll } from './Scroll'

export class ScrollOfRemoveCurse extends Scroll {
  private static readonly TXT_PROCCED =
    'Your pack glows with a cleansing light, and a malevolent energy disperses.'
  private static readonly TXT_NOT_PROCCED = 'Your pack glows with a cleansing light, but nothing happens.'

  constructor() {
    super()
    this.name = 'Scroll of Remove Curse'
  }

  protected override doRead(): void {
    const user = Item.curUser as Hero

    if (user.sprite !== null) {
      new Flare(6, 32).show(user.sprite, 2)
    }
    Sample.INSTANCE.play(Assets.SND_READ)
    Invisibility.dispel()

    let procced = ScrollOfRemoveCurse.uncurse(user, ...user.belongings.backpack.items)
    procced =
      ScrollOfRemoveCurse.uncurse(
        user,
        user.belongings.weapon,
        user.belongings.armor,
        user.belongings.ring1,
        user.belongings.ring2,
      ) || procced

    Buff.detachFrom(user, Weakness)

    if (procced) {
      GLog.p(ScrollOfRemoveCurse.TXT_PROCCED)
    } else {
      GLog.i(ScrollOfRemoveCurse.TXT_NOT_PROCCED)
    }

    this.setKnown()

    this.readAnimation()
  }

  public override desc(): string {
    return (
      'The incantation on this scroll will instantly strip from ' +
      "the reader's weapon, armor, rings and carried items any evil " +
      'enchantments that might prevent the wearer from removing them.'
    )
  }

  public static uncurse(hero: Hero, ...items: (Item | null)[]): boolean {
    let procced = false
    for (const item of items) {
      if (item !== null && item.cursed) {
        item.cursed = false
        procced = true
      }
    }

    if (procced) {
      hero.sprite?.emitter()?.start(ShadowParticle.UP, 0.05, 10)
    }

    return procced
  }

  public override price(): number {
    return this.isKnown() ? 30 * this.quantity : super.price()
  }
}

registerClass('com.watabou.pixeldungeon.items.scrolls.ScrollOfRemoveCurse', ScrollOfRemoveCurse)
bindLate('ScrollOfRemoveCurse', ScrollOfRemoveCurse)
