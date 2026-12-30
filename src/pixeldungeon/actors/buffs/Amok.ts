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
import { bindLate } from '@/pixeldungeon/late'
import { FlavourBuff } from './FlavourBuff'
import { text } from '@/pixeldungeon/content/Strings'

/** Sends a creature berserk: it attacks whatever is nearest, friend or foe. */
export class Amok extends FlavourBuff {
  public override toString(): string {
    return text('actors.buffs.Amok.toString')
  }
}

registerClass('com.watabou.pixeldungeon.actors.buffs.Amok', Amok)

// Dungeon.findPath reads this through `late`; see late.ts.
bindLate('Amok', Amok)
