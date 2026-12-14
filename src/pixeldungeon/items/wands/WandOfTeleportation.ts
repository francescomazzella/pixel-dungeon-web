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
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { MagicMissile } from '@/pixeldungeon/effects/MagicMissile'
import { Item } from '@/pixeldungeon/items/Item'
import { ScrollOfTeleportation } from '@/pixeldungeon/items/scrolls/ScrollOfTeleportation'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Wand } from './Wand'

/** Throws whatever it hits somewhere else on the level -- the hero included. */
export class WandOfTeleportation extends Wand {
  constructor() {
    super()

    this.name = 'Wand of Teleportation'
  }

  protected override onZap(cell: number): void {
    const user = Item.curUser as Hero
    const ch = Actor.findChar(cell)

    if (ch === (user as unknown)) {
      this.setKnown()
      ScrollOfTeleportation.teleportHero(user)
    } else if (ch !== null) {
      let count = 10
      let pos: number
      do {
        pos = Dungeon.level.randomRespawnCell()
        if (count-- <= 0) {
          break
        }
      } while (pos === -1)

      if (pos === -1) {
        GLog.w(ScrollOfTeleportation.TXT_NO_TELEPORT)
      } else {
        ch.pos = pos
        ch.sprite?.place(ch.pos)
        if (ch.sprite !== null) {
          ch.sprite.visible = Dungeon.visible[pos]
        }
        GLog.i(user.name + ' teleported ' + ch.name + ' to somewhere')
      }
    } else {
      GLog.i('nothing happened')
    }
  }

  protected override fx(cell: number, callback: Callback): void {
    const user = Item.curUser as Hero
    MagicMissile.coldLight(user.sprite!.parent!, user.pos, cell, callback)
    Sample.INSTANCE.play(Assets.SND_ZAP)
  }

  public override desc(): string {
    return (
      'A blast from this wand will teleport a creature against ' +
      'its will to a random place on the current level.'
    )
  }
}

registerClass('com.watabou.pixeldungeon.items.wands.WandOfTeleportation', WandOfTeleportation)
