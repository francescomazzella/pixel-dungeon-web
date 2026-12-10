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
import type { Bundle } from '@/watabou/utils/Bundle'

/** Upstream `HeroSubClass`, as a string union in declaration order. */
export const HERO_SUBCLASSES = [
  'NONE',
  'GLADIATOR',
  'BERSERKER',
  'WARLOCK',
  'BATTLEMAGE',
  'ASSASSIN',
  'FREERUNNER',
  'SNIPER',
  'WARDEN',
] as const

export type HeroSubClass = (typeof HERO_SUBCLASSES)[number]

/** Upstream `HeroSubClass`'s methods, as statics taking the value. */
export class HeroSubClasses {
  private constructor() {}

  /** Upstream returns null for NONE. */
  public static title(sub: HeroSubClass): string | null {
    switch (sub) {
      case 'NONE':
        return null
      case 'GLADIATOR':
        return 'gladiator'
      case 'BERSERKER':
        return 'berserker'
      case 'WARLOCK':
        return 'warlock'
      case 'BATTLEMAGE':
        return 'battlemage'
      case 'ASSASSIN':
        return 'assassin'
      case 'FREERUNNER':
        return 'freerunner'
      case 'SNIPER':
        return 'sniper'
      case 'WARDEN':
        return 'warden'
    }
  }

  private static readonly SUBCLASS = 'subClass'

  /** Upstream `subClass.storeInBundle( bundle )`. */
  public static storeInBundle(sub: HeroSubClass, bundle: Bundle): void {
    bundle.put(HeroSubClasses.SUBCLASS, sub)
  }

  /** Upstream falls back to NONE for anything valueOf rejects. */
  public static restoreInBundle(bundle: Bundle): HeroSubClass {
    const value = bundle.getString(HeroSubClasses.SUBCLASS)
    return (HERO_SUBCLASSES as readonly string[]).includes(value) ? (value as HeroSubClass) : 'NONE'
  }
}
