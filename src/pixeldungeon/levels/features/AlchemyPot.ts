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

import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { Item } from '@/pixeldungeon/items/Item'
import { late } from '@/pixeldungeon/late'
import type { WndBagListener } from '@/pixeldungeon/windows/WndBag'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_SELECT_SEED = (): string => text('levels.features.AlchemyPot.TXT_SELECT_SEED')

/** Walking up to the pot opens the seed pouch; the seed picked is thrown in. */
export class AlchemyPot {
  private constructor() {}

  private static hero: Hero
  private static pos: number

  public static operate(hero: Hero, pos: number): void {
    AlchemyPot.hero = hero
    AlchemyPot.pos = pos

    late.GameScene.selectItem(AlchemyPot.itemSelector, 'SEED', TXT_SELECT_SEED())
  }

  private static readonly itemSelector: WndBagListener = {
    onSelect(item: Item | null): void {
      if (item !== null) {
        item.cast(AlchemyPot.hero, AlchemyPot.pos)
      }
    },
  }
}
