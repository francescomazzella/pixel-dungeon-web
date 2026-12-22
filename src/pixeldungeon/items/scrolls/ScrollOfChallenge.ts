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

import { late } from '@/pixeldungeon/late'
import { registerClass } from '@/java/registry'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Invisibility } from '@/pixeldungeon/actors/buffs/Invisibility'
import { Rage } from '@/pixeldungeon/actors/buffs/Rage'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { Item } from '@/pixeldungeon/items/Item'
import { Level } from '@/pixeldungeon/levels/Level'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Scroll } from './Scroll'

export class ScrollOfChallenge extends Scroll {
  constructor() {
    super()
    this.name = 'Scroll of Challenge'
  }

  protected override doRead(): void {
    const user = Item.curUser as Hero

    for (const mob of [...Dungeon.level.mobs]) {
      mob.beckon(user.pos)
      if (Dungeon.visible[mob.pos]) {
        Buff.affectFor(mob, Rage, Level.distance(user.pos, mob.pos))
      }
    }

    for (const heap of Dungeon.level.heaps.values()) {
      if (heap.type === 'MIMIC') {
        // Mimic comes through `late`: the mobs reach the items.
        const m = late.Mimic.spawnAt(heap.pos, heap.items)
        if (m !== null) {
          m.beckon((Item.curUser as Hero).pos)
          heap.destroy()
        }
      }
    }

    GLog.w('The scroll emits a challenging roar that echoes throughout the dungeon!')
    this.setKnown()

    user.sprite?.centerEmitter()?.start(Speck.factory(Speck.SCREAM), 0.3, 3)
    Sample.INSTANCE.play(Assets.SND_CHALLENGE)
    Invisibility.dispel()

    this.readAnimation()
  }

  public override desc(): string {
    return (
      'When read aloud, this scroll will unleash a challenging roar ' +
      "that will awaken all monsters and alert them to the reader's location."
    )
  }
}

registerClass('com.watabou.pixeldungeon.items.scrolls.ScrollOfChallenge', ScrollOfChallenge)
