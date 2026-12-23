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

// Older saves name classes that have since been renamed or moved.

import { describe, expect, it } from 'vitest'
import '@/pixeldungeon/registry'
import { forName } from '@/java/registry'
import { Bundle } from '@/watabou/utils/Bundle'
import { ALIASES, PixelDungeon } from './PixelDungeon'
import { TitleScene } from './scenes/TitleScene'
import { ScrollOfUpgrade } from './items/scrolls/ScrollOfUpgrade'
import { Seed as DreamweedSeed } from './plants/Dreamweed'

describe('Bundle aliases', () => {
  it("are upstream's twenty-five, each naming a class the port registers", () => {
    expect(ALIASES).toHaveLength(25)
    for (const [className] of ALIASES) {
      expect(forName(className), className).toBeDefined()
    }
  })

  it('let an old save load as the class that replaced it', () => {
    // The game registers them as it is made.
    new PixelDungeon(TitleScene)
    for (const [alias, expected] of [
      ['com.watabou.pixeldungeon.items.scrolls.ScrollOfEnhancement', ScrollOfUpgrade],
      ['com.watabou.pixeldungeon.plants.Blindweed$Seed', DreamweedSeed],
    ] as const) {
      const outer = new Bundle()
      const inner = Bundle.read(JSON.stringify({ __className: alias })) as Bundle
      outer.put('item', inner)
      const back = Bundle.read(outer.toString()) as Bundle
      expect(back.get('item')).toBeInstanceOf(expected)
    }
  })
})
