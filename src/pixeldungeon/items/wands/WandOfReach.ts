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
import type { Callback } from '@/watabou/utils/misc'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Char } from '@/pixeldungeon/actors/Char'
import { MagicMissile } from '@/pixeldungeon/effects/MagicMissile'
import { Swap } from '@/pixeldungeon/effects/Swap'
import type { Heap } from '@/pixeldungeon/items/Heap'
import { Level } from '@/pixeldungeon/levels/Level'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { Ballistica } from '@/pixeldungeon/mechanics/Ballistica'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { optionalLate } from '@/pixeldungeon/late'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Item } from '../Item'
import { Wand } from './Wand'

const TXT_YOU_NOW_HAVE = 'You have magically transported %s into your backpack'

/**
 * A wave of force along the shot: it swaps places with the first creature it
 * meets, pulls the first heap into the pack, and on its way trips traps,
 * tramples grass and swings doors the other way.
 */
export class WandOfReach extends Wand {
  constructor() {
    super()

    this.name = 'Wand of Reach'
    this.hitChars = false
  }

  protected override onZap(_cell: number): void {
    const reach = Math.min(Ballistica.distance, this.power() + 4)
    let mapUpdated = false

    for (let i = 1; i < reach; i++) {
      const c = Ballistica.trace[i]
      const before = Dungeon.level.map[c]

      const ch: Char | null = Actor.findChar(c)
      if (ch !== null) {
        // -1: the swap takes the place of this turn rather than queueing after it.
        Actor.addDelayed(new Swap(Item.curUser as Char, ch), -1)
        break
      }

      const heap = Dungeon.level.heaps.get(c)
      if (heap !== null) {
        switch (heap.type) {
          case 'HEAP':
            this.transport(heap)
            break
          case 'CHEST':
          case 'MIMIC':
          case 'TOMB':
          case 'SKELETON':
            if (Item.curUser !== null) {
              heap.open(Item.curUser)
            }
            break
          default:
        }
        break
      }

      Dungeon.level.press(c, null)

      if (before === Terrain.OPEN_DOOR) {
        Level.set(c, Terrain.DOOR)
        GameScene.updateMapCell(c)
      } else if (Level.water[c]) {
        GameScene.ripple(c)
      }

      mapUpdated = mapUpdated || Dungeon.level.map[c] !== before
    }

    if (mapUpdated) {
      Dungeon.observe()
    }
  }

  /** Pulls a heap's top item into the pack, announcing anything worth knowing. */
  private transport(heap: Heap): void {
    const user = Item.curUser
    if (user === null) {
      return
    }

    const item = heap.pickUp()

    if (!item.doPickUp(user)) {
      Dungeon.level.drop(item, user.pos).sprite?.drop()
      return
    }

    // Dew is drunk on the way in, so there is nothing to announce.
    const Dewdrop = optionalLate('Dewdrop')
    if (Dewdrop !== null && item instanceof Dewdrop) {
      return
    }

    // The four items worth shouting about, and only once they are known.
    const notable = (
      ['ScrollOfUpgrade', 'ScrollOfEnchantment', 'PotionOfStrength', 'PotionOfMight'] as const
    ).some((name) => {
      const cls = optionalLate(name)
      return cls !== null && item instanceof cls && (item as unknown as { isKnown(): boolean }).isKnown()
    })

    if (notable) {
      GLog.p(TXT_YOU_NOW_HAVE, item.toString())
    } else {
      GLog.i(TXT_YOU_NOW_HAVE, item.toString())
    }
  }

  protected override fx(cell: number, callback: Callback): void {
    const sprite = Item.curUser?.sprite
    if (sprite?.parent != null) {
      MagicMissile.force(sprite.parent, Item.curUser!.pos, cell, callback)
    } else {
      callback.call()
    }
    Sample.INSTANCE.play(Assets.SND_ZAP)
  }

  public override desc(): string {
    return (
      'This utility wand can be used to grab objects from a distance and to switch places with enemies. ' +
      'Waves of magic force radiated from it will affect all cells on their way triggering traps, ' +
      'trampling high vegetation, opening closed doors and closing open ones.'
    )
  }
}

registerClass('com.watabou.pixeldungeon.items.wands.WandOfReach', WandOfReach)
