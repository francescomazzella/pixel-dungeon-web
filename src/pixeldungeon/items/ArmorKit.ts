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
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Speck } from '@/pixeldungeon/effects/Speck'
import type { Armor } from '@/pixeldungeon/items/armor/Armor'
import { late } from '@/pixeldungeon/late'
import type { HeroSprite } from '@/pixeldungeon/sprites/HeroSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import type { WndBagListener } from '@/pixeldungeon/windows/WndBag'
import { Item } from '@/pixeldungeon/items/Item'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'

const AC_APPLY = 'APPLY'

const TXT_SELECT_ARMOR = 'Select an armor to upgrade'
const TXT_UPGRADED = 'you applied the armor kit to upgrade your %s'

const TIME_TO_UPGRADE = 2

/**
 * The King's prize: it turns any armour into the wearer's class armour.
 *
 * It is spent in the making, and the new armour keeps the old one's strength,
 * protection and glyph.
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
      ArmorKit.curUser = hero
      // GameScene comes through `late`: it reaches the items.
      late.GameScene.selectItem(this.itemSelector, 'ARMOR', TXT_SELECT_ARMOR)
    } else {
      super.execute(hero, action)
    }
  }

  /**
   * Upstream's private `upgrade( Armor )`, renamed: it would clash with
   * `Item.upgrade()`. The armour picker calls it.
   */
  public applyTo(armor: Armor): void {
    const user = ArmorKit.curUser as Hero

    this.detach(user.belongings.backpack)

    user.sprite?.centerEmitter()?.start(Speck.factory(Speck.KIT), 0.05, 10)
    user.spend(TIME_TO_UPGRADE)
    user.busy()

    GLog.w(TXT_UPGRADED, armor.getName())

    // ClassArmor comes through `late`: armour reaches the items.
    const classArmor = late.ClassArmor.upgrade(user, armor)
    if (user.belongings.armor === armor) {
      user.belongings.armor = classArmor
      ;(user.sprite as HeroSprite | null)?.updateArmor()
    } else {
      armor.detach(user.belongings.backpack)
      classArmor.collect(user.belongings.backpack)
    }

    user.sprite?.operate(user.pos)
    Sample.INSTANCE.play(Assets.SND_EVOKE)
  }

  private readonly itemSelector: WndBagListener = {
    onSelect: (item: Item | null): void => {
      if (item !== null) {
        this.applyTo(item as Armor)
      }
    },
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
