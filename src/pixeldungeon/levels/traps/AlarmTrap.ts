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

import { Sample } from '@/watabou/noosa/audio/Sample'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Char } from '@/pixeldungeon/actors/Char'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { text } from '@/pixeldungeon/content/Strings'

/** 0xDD3333 */
export class AlarmTrap {
  private constructor() {}

  /** Calls every monster on the floor, except the one that set it off, to the trap. */
  public static trigger(pos: number, ch: Char | null): void {
    for (const mob of Dungeon.level.mobs) {
      if (mob !== ch) {
        mob.beckon(pos)
      }
    }

    if (Dungeon.visible[pos]) {
      GLog.w(text('levels.traps.AlarmTrap.trigger.log1'))
      CellEmitter.center(pos)?.start(Speck.factory(Speck.SCREAM), 0.3, 3)
    }

    Sample.INSTANCE.play(Assets.SND_ALERT)
  }
}
