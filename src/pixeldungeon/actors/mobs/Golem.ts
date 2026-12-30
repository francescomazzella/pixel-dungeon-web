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
import { late } from '@/pixeldungeon/late'
import { Mob } from './Mob'
import { text } from '@/pixeldungeon/content/Strings'

/** Slow, heavy and unmoved by anything aimed at a mind it does not have. */
export class Golem extends Mob {
  constructor() {
    super()
    this.useDef('Golem')
  }

  public override defenseVerb(): string {
    return text('actors.mobs.Golem.defenseVerb')
  }

  public override die(cause: unknown): void {
    // The imp comes through `late`: it imports this class to recognise it.
    late.Imp.Quest.process(this)
    super.die(cause)
  }

  /** No mind to madden, frighten or put to sleep. */
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Golem', Golem)
