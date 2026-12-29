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
import type { Ghost } from '@/pixeldungeon/actors/mobs/npcs/Ghost'
import type { Item } from '@/pixeldungeon/items/Item'
import { late } from '@/pixeldungeon/late'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { WndQuest } from './WndQuest'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_WEAPON = (): string => text('windows.WndSadGhost.TXT_WEAPON')
const TXT_ARMOR = (): string => text('windows.WndSadGhost.TXT_ARMOR')

/** The ghost's thanks, and the choice of his weapon or his armour. */
export class WndSadGhost extends WndQuest {
  private ghost: Ghost
  private questItem: Item | null

  constructor(ghost: Ghost, item: Item | null, text: string) {
    super(ghost, text, TXT_WEAPON(), TXT_ARMOR())

    this.ghost = ghost
    this.questItem = item
  }

  protected override onSelect(index: number): void {
    const hero = Dungeon.hero
    if (hero === null) {
      return
    }

    if (this.questItem !== null) {
      this.questItem.detach(hero.belongings.backpack)
    }

    // Ghost.Quest comes through `late`: the ghost reaches this window.
    const quest = late.Ghost.Quest
    const reward = index === 0 ? quest.weapon : quest.armor
    if (reward !== null) {
      if (reward.doPickUp(hero)) {
        GLog.i(Hero.TXT_YOU_NOW_HAVE, reward.getName())
      } else {
        Dungeon.level.drop(reward, this.ghost.pos).sprite?.drop()
      }
    }

    this.ghost.yell('Farewell, adventurer!')
    this.ghost.die(null)

    quest.complete()
  }
}
