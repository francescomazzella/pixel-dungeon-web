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

import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { Wandmaker } from '@/pixeldungeon/actors/mobs/npcs/Wandmaker'
import type { Item } from '@/pixeldungeon/items/Item'
import { late } from '@/pixeldungeon/late'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { WndQuest } from './WndQuest'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_MESSAGE = (): string => text('windows.WndWandmaker.TXT_MESSAGE')
const TXT_BATTLE = (): string => text('windows.WndWandmaker.TXT_BATTLE')
const TXT_NON_BATTLE = (): string => text('windows.WndWandmaker.TXT_NON_BATTLE')
// Upstream spells the constant TXT_FARAWELL().
const TXT_FARAWELL = (): string => text('windows.WndWandmaker.TXT_FARAWELL')

/** The wandmaker's thanks, and the choice of his battle or non-battle wand. */
export class WndWandmaker extends WndQuest {
  private wandmaker: Wandmaker
  private questItem: Item

  constructor(wandmaker: Wandmaker, item: Item) {
    super(wandmaker, TXT_MESSAGE(), TXT_BATTLE(), TXT_NON_BATTLE())

    this.wandmaker = wandmaker
    this.questItem = item
  }

  protected override onSelect(index: number): void {
    const hero = Dungeon.hero
    if (hero === null) {
      return
    }

    this.questItem.detach(hero.belongings.backpack)

    // Wandmaker.Quest comes through `late`: the wandmaker reaches this window.
    const quest = late.Wandmaker.Quest
    const reward = index === 0 ? quest.wand1 : quest.wand2
    if (reward !== null) {
      reward.identify()
      if (reward.doPickUp(hero)) {
        GLog.i(Hero.TXT_YOU_NOW_HAVE, reward.getName())
      } else {
        Dungeon.level.drop(reward, this.wandmaker.pos).sprite?.drop()
      }
    }

    this.wandmaker.yell(Utils.format(TXT_FARAWELL(), hero.className()))
    this.wandmaker.destroy()
    this.wandmaker.sprite?.die()

    quest.complete()
  }
}
