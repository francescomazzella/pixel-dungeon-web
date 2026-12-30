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
import { Strings, text } from '@/pixeldungeon/content/Strings'
import { Content } from '@/pixeldungeon/content/Content'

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

/** Upstream's, and a mod's (`mymod:Paladin`): content/heroes.ts says what each is. */
export type HeroSubClass = (typeof HERO_SUBCLASSES)[number] | `${string}:${string}`

/** Upstream `HeroSubClass`'s methods, as statics taking the value. */
export class HeroSubClasses {
  private constructor() {}

  /** Upstream returns null for NONE. */
  public static title(sub: HeroSubClass): string | null {
    return sub === 'NONE' ? null : Strings.words(Content.subClass(sub).title)
  }

  /** Upstream `desc()`: what the way of fighting gives. Underscores mark highlights. */
  public static desc(sub: HeroSubClass): string {
    return sub === 'NONE'
      ? text('actors.hero.HeroSubClass.HeroSubClasses.desc.NONE')
      : Strings.words(Content.subClass(sub).desc)
  }

  private static readonly SUBCLASS = 'subClass'

  /** Upstream `subClass.storeInBundle( bundle )`. */
  public static storeInBundle(sub: HeroSubClass, bundle: Bundle): void {
    bundle.put(HeroSubClasses.SUBCLASS, sub)
  }

  /** Upstream falls back to NONE for anything valueOf rejects. */
  public static restoreInBundle(bundle: Bundle): HeroSubClass {
    const value = bundle.getString(HeroSubClasses.SUBCLASS)
    return Content.hasSubClass(value) ? (value as HeroSubClass) : 'NONE'
  }
}
