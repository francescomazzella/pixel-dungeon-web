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
import { Game } from '@/watabou/noosa/Game'
import { Badges } from '@/pixeldungeon/Badges'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Statistics } from '@/pixeldungeon/Statistics'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Item } from '@/pixeldungeon/items/Item'
import { bindLate, late } from '@/pixeldungeon/late'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'

const AC_END = 'END THE GAME'

/** What the whole descent is for. Picking it up offers to end the game. */
export class Amulet extends Item {
  constructor() {
    super()

    this.name = 'Amulet of Yendor'
    this.image = ItemSpriteSheet.AMULET

    this.unique = true
  }

  public override actions(hero: Hero): string[] {
    const actions = super.actions(hero)
    actions.push(AC_END)
    return actions
  }

  public override execute(hero: Hero, action: string): void {
    if (action === AC_END) {
      Amulet.showAmuletScene(false)
    } else {
      super.execute(hero, action)
    }
  }

  public override doPickUp(hero: Hero): boolean {
    if (!super.doPickUp(hero)) {
      return false
    }

    // The offer is made once, the first time it is lifted.
    if (!Statistics.amuletObtained) {
      Statistics.amuletObtained = true
      Badges.validateVictory()
      Amulet.showAmuletScene(true)
    }

    return true
  }

  /**
   * AmuletScene comes through `late`: it is a scene, and this is an Item.
   *
   * Upstream swallows the IOException from saveAll. The port's writes do not
   * throw, so there is nothing to swallow.
   */
  private static showAmuletScene(showText: boolean): void {
    Dungeon.saveAll()
    late.AmuletScene.noText = !showText
    Game.switchScene(late.AmuletScene)
  }

  public override isIdentified(): boolean {
    return true
  }

  public override isUpgradable(): boolean {
    return false
  }

  public override info(): string {
    return (
      'The Amulet of Yendor is the most powerful known artifact of unknown origin. It is said that the amulet ' +
      'is able to fulfil any wish if its owner\'s will-power is strong enough to "persuade" it to do it.'
    )
  }
}

registerClass('com.watabou.pixeldungeon.items.Amulet', Amulet)

bindLate('Amulet', Amulet)
