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
import { late } from '@/pixeldungeon/late'
import { MysteryMeat } from '@/pixeldungeon/items/food/MysteryMeat'
import { registerClass } from '@/java/registry'
import { Mob } from './Mob'
import { text } from '@/pixeldungeon/content/Strings'

export class Crab extends Mob {
  constructor() {
    super()
    this.useDef('Crab')
    this.loot = new MysteryMeat()
    this.lootChance = 0.167
  }

  public override defenseVerb(): string {
    return text('actors.mobs.Crab.defenseVerb')
  }

  public override die(cause: unknown): void {
    // The Ghost comes through `late`: the npcs import Mob, which imports these.
    late.Ghost.Quest.processSewersKill(this.pos)
    super.die(cause)
  }
}

registerClass('com.watabou.pixeldungeon.actors.mobs.Crab', Crab)
