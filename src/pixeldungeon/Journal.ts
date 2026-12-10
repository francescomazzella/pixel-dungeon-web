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
import type { Bundlable, Bundle } from '@/watabou/utils/Bundle'
import { Dungeon } from './Dungeon'

/** Upstream `Journal.Feature`, as a string union in declaration order. */
const FEATURE_DESC = {
  WELL_OF_HEALTH: 'Well of Health',
  WELL_OF_AWARENESS: 'Well of Awareness',
  WELL_OF_TRANSMUTATION: 'Well of Transmutation',
  SACRIFICIAL_FIRE: 'Sacrificial chamber',
  ALCHEMY: 'Alchemy pot',
  GARDEN: 'Garden',
  STATUE: 'Animated statue',

  GHOST: 'Sad ghost',
  WANDMAKER: 'Old wandmaker',
  TROLL: 'Troll blacksmith',
  IMP: 'Ambitious imp',
} as const

export type Feature = keyof typeof FEATURE_DESC

/** Upstream `Journal.Record`. */
export class Record implements Bundlable {
  private static readonly FEATURE = 'feature'
  private static readonly DEPTH = 'depth'

  public feature: Feature = 'WELL_OF_HEALTH'
  public depth = 0

  constructor(feature?: Feature, depth?: number) {
    if (feature !== undefined && depth !== undefined) {
      this.feature = feature
      this.depth = depth
    }
  }

  public compareTo(another: Record): number {
    return another.depth - this.depth
  }

  public restoreFromBundle(bundle: Bundle): void {
    const name = bundle.getString(Record.FEATURE)
    if (!Object.prototype.hasOwnProperty.call(FEATURE_DESC, name)) {
      // Feature.valueOf throws on a name it does not know.
      throw new Error(`Journal.Record: unknown feature "${name}"`)
    }
    this.feature = name as Feature
    this.depth = bundle.getInt(Record.DEPTH)
  }

  public storeInBundle(bundle: Bundle): void {
    bundle.put(Record.FEATURE, this.feature)
    bundle.put(Record.DEPTH, this.depth)
  }
}

/** The notes on special places and quest-givers the hero has found, by depth. */
export class Journal {
  private constructor() {}

  /** Upstream `Feature.desc`. */
  public static desc(feature: Feature): string {
    return FEATURE_DESC[feature]
  }

  public static records: Record[] = []

  public static reset(): void {
    Journal.records = []
  }

  private static readonly JOURNAL = 'journal'

  public static storeInBundle(bundle: Bundle): void {
    bundle.put(Journal.JOURNAL, Journal.records)
  }

  public static restoreFromBundle(bundle: Bundle): void {
    Journal.records = []
    for (const rec of bundle.getCollection(Journal.JOURNAL)) {
      Journal.records.push(rec as Record)
    }
  }

  public static add(feature: Feature): void {
    for (const rec of Journal.records) {
      if (rec.feature === feature && rec.depth === Dungeon.depth) {
        return
      }
    }

    Journal.records.push(new Record(feature, Dungeon.depth))
  }

  public static remove(feature: Feature): void {
    const size = Journal.records.length
    for (let i = 0; i < size; i++) {
      const rec = Journal.records[i]
      if (rec.feature === feature && rec.depth === Dungeon.depth) {
        Journal.records.splice(i, 1)
        return
      }
    }
  }
}

registerClass('com.watabou.pixeldungeon.Journal$Record', Record)
