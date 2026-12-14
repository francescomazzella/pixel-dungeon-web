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
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Slow } from '@/pixeldungeon/actors/buffs/Slow'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { MagicMissile } from '@/pixeldungeon/effects/MagicMissile'
import { Item } from '@/pixeldungeon/items/Item'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Wand } from './Wand'

/** Halves whatever it hits: every action it takes costs twice the time. */
export class WandOfSlowness extends Wand {
  constructor() {
    super()

    this.name = 'Wand of Slowness'
  }

  protected override onZap(cell: number): void {
    const ch = Actor.findChar(cell)
    if (ch !== null) {
      Buff.affectFor(ch, Slow, Slow.duration(ch) / 3 + this.power())
    } else {
      GLog.i('nothing happened')
    }
  }

  protected override fx(cell: number, callback: Callback): void {
    const user = Item.curUser as Hero
    MagicMissile.slowness(user.sprite!.parent!, user.pos, cell, callback)
    Sample.INSTANCE.play(Assets.SND_ZAP)
  }

  public override desc(): string {
    return (
      'This wand will cause a creature to move and attack ' +
      'at half its ordinary speed until the effect ends'
    )
  }
}

registerClass('com.watabou.pixeldungeon.items.wands.WandOfSlowness', WandOfSlowness)
