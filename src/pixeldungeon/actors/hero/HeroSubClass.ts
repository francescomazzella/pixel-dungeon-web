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
import { text } from '@/pixeldungeon/content/Strings'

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
        return text('actors.hero.HeroSubClass.HeroSubClasses.title.GLADIATOR')
      case 'BERSERKER':
        return text('actors.hero.HeroSubClass.HeroSubClasses.title.BERSERKER')
      case 'WARLOCK':
        return text('actors.hero.HeroSubClass.HeroSubClasses.title.WARLOCK')
      case 'BATTLEMAGE':
        return text('actors.hero.HeroSubClass.HeroSubClasses.title.BATTLEMAGE')
      case 'ASSASSIN':
        return text('actors.hero.HeroSubClass.HeroSubClasses.title.ASSASSIN')
      case 'FREERUNNER':
        return text('actors.hero.HeroSubClass.HeroSubClasses.title.FREERUNNER')
      case 'SNIPER':
        return text('actors.hero.HeroSubClass.HeroSubClasses.title.SNIPER')
      case 'WARDEN':
        return text('actors.hero.HeroSubClass.HeroSubClasses.title.WARDEN')
    }
  }

  /** Upstream `desc()`: what the way of fighting gives. Underscores mark highlights. */
  public static desc(sub: HeroSubClass): string {
    switch (sub) {
      case 'GLADIATOR':
        return (
          'A successful attack with a melee weapon allows the _Gladiator_ to start a combo, ' +
          'in which every next successful hit inflicts more damage.'
        )
      case 'BERSERKER':
        return (
          'When severely wounded, the _Berserker_ enters a state of wild fury ' +
          'significantly increasing his damage output.'
        )
      case 'WARLOCK':
        return (
          'After killing an enemy the _Warlock_ consumes its soul. ' +
          'It heals his wounds and satisfies his hunger.'
        )
      case 'BATTLEMAGE':
        return (
          'When fighting with a wand in his hands, the _Battlemage_ inflicts additional damage depending ' +
          'on the current number of charges. Every successful hit restores 1 charge to this wand.'
        )
      case 'ASSASSIN':
        return text('actors.hero.HeroSubClass.HeroSubClasses.desc.ASSASSIN')
      case 'FREERUNNER':
        return (
          'The _Freerunner_ can move almost twice faster, than most of the monsters. When he ' +
          'is running, the Freerunner is much harder to hit. For that he must be unencumbered and not starving.'
        )
      case 'SNIPER':
        return (
          "_Snipers_ are able to detect weak points in an enemy's armor, " +
          'effectively ignoring it when using a missile weapon.'
        )
      case 'WARDEN':
        return (
          'Having a strong connection with forces of nature gives _Wardens_ an ability to gather dewdrops and ' +
          'seeds from plants. Also trampling a high grass grants them a temporary armor buff.'
        )
      case 'NONE':
        return text('actors.hero.HeroSubClass.HeroSubClasses.desc.NONE')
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
