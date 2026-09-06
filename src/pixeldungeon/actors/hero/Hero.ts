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

import { notPorted, skipped } from '@/java/notPorted'
import { Char } from '../Char'

/** Upstream `HeroSubClass`, as a string union. */
export type HeroSubClass =
  | 'NONE'
  | 'GLADIATOR'
  | 'BERSERKER'
  | 'WARLOCK'
  | 'BATTLEMAGE'
  | 'ASSASSIN'
  | 'FREERUNNER'
  | 'SNIPER'
  | 'WARDEN'

/**
 * PARTIAL PORT — vertical slice.
 *
 * Only the surface `Actor`, `Char` and `Level` reach for while walking: the
 * hero exists, is alive, occupies a cell and can be interrupted. Inventory,
 * levelling, classes and combat are not ported.
 */
export class Hero extends Char {
  public lvl = 1
  public subClass: HeroSubClass = 'NONE'

  /** Upstream fields consulted by Char.attack; null until items are ported. */
  public rangedWeapon: unknown = null
  public killerGlyph: unknown = null

  constructor() {
    super()
    this.name = 'you'
    this.HT = this.HP = 20
  }

  public interrupt(): void {
    skipped('Hero.interrupt (action queue)')
  }

  protected override act(): boolean {
    notPorted('Hero.act (input-driven actions)')
  }
}
