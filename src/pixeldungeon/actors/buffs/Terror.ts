/*
 * Pixel Dungeon
 * Copyright (C) 2012-2015 Oleg Dolya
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
import type { Bundle } from '@/watabou/utils/Bundle'
import type { Char } from '../Char'
import { FlavourBuff } from './FlavourBuff'
import { text } from '@/pixeldungeon/content/Strings'

/** Frightens a creature into fleeing from whoever caused it. */
export class Terror extends FlavourBuff {
  public static readonly DURATION = 10

  /** The id of the Char being fled from — see `Actor.findById`. */
  public object = 0

  private static readonly OBJECT = 'object'

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(Terror.OBJECT, this.object)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.object = bundle.getInt(Terror.OBJECT)
  }

  public override toString(): string {
    return text('actors.buffs.Terror.toString')
  }

  /** Being hurt snaps a creature out of terror, unless it was only just applied. */
  public static recover(target: Char): void {
    const terror = target.buff(Terror)
    if (terror !== null && terror.cooldown() < Terror.DURATION) {
      target.remove(terror)
    }
  }
}

registerClass('com.watabou.pixeldungeon.actors.buffs.Terror', Terror)
