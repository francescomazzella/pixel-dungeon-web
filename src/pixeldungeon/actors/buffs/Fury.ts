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
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { bindLate } from '@/pixeldungeon/late'
import { Buff } from './Buff'
import { text } from '@/pixeldungeon/content/Strings'

/**
 * The berserker's fury: half as much damage again while he is at or below
 * this fraction of his health. It lifts once he is above it.
 */
export class Fury extends Buff {
  public static readonly LEVEL = 0.4

  public override act(): boolean {
    if (this.target.HP > this.target.HT * Fury.LEVEL) {
      this.detach()
    }

    this.spend(Buff.TICK)
    return true
  }

  public override icon(): number {
    return BuffIndicator.FURY
  }

  public override toString(): string {
    return text('actors.buffs.Fury.toString')
  }
}

registerClass('com.watabou.pixeldungeon.actors.buffs.Fury', Fury)
bindLate('Fury', Fury)
