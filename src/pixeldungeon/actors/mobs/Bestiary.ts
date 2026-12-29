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
import type { NoArgType } from '@/java/lang'
import { Content } from '@/pixeldungeon/content/Content'
import { Random } from '@/watabou/utils/Random'
import { bindLate } from '@/pixeldungeon/late'
import type { Char } from '../Char'
import { Mob } from './Mob'

/** A spawn table entry: how often, and what. */
// Every mob the tables name, so each has registered by the time one spawns.
import './Bat'
import './Brute'
import './Crab'
import './DM300'
import './Elemental'
import './Eye'
import './Gnoll'
import './Golem'
import './Goo'
import './King'
import './Monk'
import './Rat'
import './Scorpio'
import './Shaman'
import './Skeleton'
import './Spinner'
import './Succubus'
import './Swarm'
import './Tengu'
import './Thief'
import './Warlock'
import './Yog'

/**
 * Who spawns where. The tables are content (content/spawns.ts); the rolls
 * are upstream's, in its order: a weighted pick of the depth's list, then
 * one in `rareOneIn` for the rare variant.
 */
export class Bestiary {
  private constructor() {}

  public static mob(depth: number): Mob {
    return new (Content.mobClass<NoArgType<Mob>>(Bestiary.mobId(depth)))()
  }

  /** One in thirty comes out as its rare variant. */
  public static mutable(depth: number): Mob {
    let id = Bestiary.mobId(depth)

    const spawns = Content.spawns()
    if (Random.Int(spawns.rareOneIn) === 0) {
      id = spawns.rare[id] ?? id
    }

    return new (Content.mobClass<NoArgType<Mob>>(id))()
  }

  private static mobId(depth: number): string {
    const spawns = Content.spawns()
    const entries = spawns.depths[depth] ?? spawns.otherwise
    return entries[Random.chances(entries.map((e) => e[0]))][1]
  }

  /** Bosses are flagged in their content (`boss`), a subclass's with its parent's. */
  public static isBoss(mob: Char): boolean {
    return mob instanceof Mob && mob.isBoss()
  }
}

bindLate('Bestiary', Bestiary)
