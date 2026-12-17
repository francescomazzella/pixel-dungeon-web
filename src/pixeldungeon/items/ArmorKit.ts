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
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Item } from '@/pixeldungeon/items/Item'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'

const AC_APPLY = 'APPLY'

/**
 * The King's prize: it turns any armour into the wearer's class armour.
 *
 * PARTIAL PORT — the kit itself is here so the King's drop is faithful and a
 * save round-trips it, but applying it needs `ClassArmor`, which belongs to the
 * subclasses and is not ported. Choosing APPLY says so rather than doing
 * nothing silently.
 */
export class ArmorKit extends Item {
  constructor() {
    super()

    this.name = 'armor kit'
    this.image = ItemSpriteSheet.KIT

    this.unique = true
  }

  public override actions(hero: Hero): string[] {
    const actions = super.actions(hero)
    actions.push(AC_APPLY)
    return actions
  }

  public override execute(hero: Hero, action: string): void {
    if (action === AC_APPLY) {
      skipped('ArmorKit.execute APPLY (needs ClassArmor and the subclasses)')
    } else {
      super.execute(hero, action)
    }
  }

  public override isUpgradable(): boolean {
    return false
  }

  public override isIdentified(): boolean {
    return true
  }

  public override info(): string {
    return (
      'Using this kit of small tools and materials anybody can transform any armor into an "epic armor", ' +
      'which will keep all properties of the original armor, but will also provide its wearer a special ability ' +
      'depending on his class. No skills in tailoring, leatherworking or blacksmithing are required.'
    )
  }
}

registerClass('com.watabou.pixeldungeon.items.ArmorKit', ArmorKit)
