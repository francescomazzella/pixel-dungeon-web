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
import { Sample } from '@/watabou/noosa/audio/Sample'
import { ShadowParticle } from '@/pixeldungeon/effects/particles/ShadowParticle'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Item } from './Item'
import { text } from '@/pixeldungeon/content/Strings'

/** An item that can be worn or wielded. */
export abstract class EquipableItem extends Item {
  private static get TXT_UNEQUIP_CURSED(): string {
    return text('items.EquipableItem.TXT_UNEQUIP_CURSED')
  }

  public static readonly AC_EQUIP = 'EQUIP'
  public static readonly AC_UNEQUIP = 'UNEQUIP'

  public override execute(hero: Hero, action: string = this.defaultAction): void {
    if (action === EquipableItem.AC_EQUIP) {
      this.doEquip(hero)
    } else if (action === EquipableItem.AC_UNEQUIP) {
      this.doUnequip(hero, true)
    } else {
      super.execute(hero, action)
    }
  }

  public override doDrop(hero: Hero): void {
    if (!this.isEquipped(hero) || this.doUnequip(hero, false, false)) {
      super.doDrop(hero)
    }
  }

  protected static equipCursed(hero: Hero): void {
    hero.sprite?.emitter()?.burst(ShadowParticle.CURSE, 6)
    Sample.INSTANCE.play(Assets.SND_CURSED)
  }

  protected time2equip(_hero: Hero): number {
    return 1
  }

  public abstract doEquip(hero: Hero): boolean

  /** Upstream `doUnequip( hero, collect, single )` and its `final` two-arg form. */
  /**
   * Something held is let go of before it is thrown -- unless it is cursed and
   * will not come off, in which case it is not thrown at all.
   */
  public override cast(user: Hero, dst: number): void {
    if (this.isEquipped(user)) {
      if (this.quantity === 1 && !this.doUnequip(user, false, false)) {
        return
      }
    }

    super.cast(user, dst)
  }

  public doUnequip(hero: Hero, collect: boolean, single = true): boolean {
    if (this.cursed) {
      GLog.w(EquipableItem.TXT_UNEQUIP_CURSED, this.getName())
      return false
    }

    if (single) {
      hero.spendAndNext(this.time2equip(hero))
    } else {
      hero.spend(this.time2equip(hero))
    }

    if (collect && !this.collect(hero.belongings.backpack)) {
      Dungeon.level.drop(this, hero.pos)
    }

    return true
  }
}
