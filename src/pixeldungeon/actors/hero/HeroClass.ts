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
import { notPorted } from '@/java/notPorted'
import { Assets } from '@/pixeldungeon/Assets'
import type { Hero } from './Hero'

/** Upstream `HeroClass`, in declaration order — the order `ordinal()` and saves use. */
export const HERO_CLASSES = ['WARRIOR', 'MAGE', 'ROGUE', 'HUNTRESS'] as const

export type HeroClass = (typeof HERO_CLASSES)[number]

/**
 * PARTIAL PORT — vertical slice.
 *
 * Upstream is an enum with methods; here the enum is a string union and the
 * methods are statics taking the value. Only `spritesheet` is ported — starting
 * kit, perks and descriptions need the items package.
 */
export class HeroClasses {
  private constructor() {}

  public static initHero(cl: HeroClass, hero: Hero): void {
    notPorted(`HeroClass.initHero(${cl}) (needs items)`)
  }

  public static spritesheet(cl: HeroClass): string {
    switch (cl) {
      case 'WARRIOR':
        return Assets.WARRIOR
      case 'MAGE':
        return Assets.MAGE
      case 'ROGUE':
        return Assets.ROGUE
      case 'HUNTRESS':
        return Assets.HUNTRESS
    }
  }

  public static ordinal(cl: HeroClass): number {
    return HERO_CLASSES.indexOf(cl)
  }
}
