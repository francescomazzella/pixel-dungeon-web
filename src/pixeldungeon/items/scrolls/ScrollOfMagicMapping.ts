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

import { bindLate } from '@/pixeldungeon/late'
import { registerClass } from '@/java/registry'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Invisibility } from '@/pixeldungeon/actors/buffs/Invisibility'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { SpellSprite } from '@/pixeldungeon/effects/SpellSprite'
import { Item } from '@/pixeldungeon/items/Item'
import { Level } from '@/pixeldungeon/levels/Level'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Scroll } from './Scroll'

export class ScrollOfMagicMapping extends Scroll {
  private static readonly TXT_LAYOUT = 'You are now aware of the level layout.'

  constructor() {
    super()
    this.name = 'Scroll of Magic Mapping'
  }

  protected override doRead(): void {
    const length = Level.LENGTH
    const map = Dungeon.level.map
    const mapped = Dungeon.level.mapped
    const discoverable = Level.discoverable

    let noticed = false

    for (let i = 0; i < length; i++) {
      const terr = map[i]

      if (discoverable[i]) {
        mapped[i] = true
        if ((Terrain.flags[terr] & Terrain.SECRET) !== 0) {
          Level.set(i, Terrain.discover(terr))
          GameScene.updateMapCell(i)

          if (Dungeon.visible[i]) {
            GameScene.discoverTile(i, terr)
            ScrollOfMagicMapping.discover(i)

            noticed = true
          }
        }
      }
    }
    Dungeon.observe()

    GLog.i(ScrollOfMagicMapping.TXT_LAYOUT)
    if (noticed) {
      Sample.INSTANCE.play(Assets.SND_SECRET)
    }

    SpellSprite.show(Item.curUser as Hero, SpellSprite.MAP)
    Sample.INSTANCE.play(Assets.SND_READ)
    Invisibility.dispel()

    this.setKnown()

    this.readAnimation()
  }

  public override desc(): string {
    return (
      'When this scroll is read, an image of crystal clarity will be etched into your memory, ' +
      'alerting you to the precise layout of the level and revealing all hidden secrets. ' +
      'The locations of items and creatures will remain unknown.'
    )
  }

  public override price(): number {
    return this.isKnown() ? 25 * this.quantity : super.price()
  }

  public static discover(cell: number): void {
    CellEmitter.get(cell)?.start(Speck.factory(Speck.DISCOVER), 0.1, 4)
  }
}

registerClass('com.watabou.pixeldungeon.items.scrolls.ScrollOfMagicMapping', ScrollOfMagicMapping)

// Reached through `late`; see late.ts.
bindLate('ScrollOfMagicMapping', ScrollOfMagicMapping)
