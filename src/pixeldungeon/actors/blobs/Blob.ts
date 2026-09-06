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
import type { Bundle } from '@/watabou/utils/Bundle'
import { Actor } from '../Actor'

/**
 * PARTIAL PORT — vertical slice.
 *
 * Gases and liquids that spread across cells. The level holds a map of them and
 * `Actor.init` schedules each one, which is all the slice needs; the diffusion
 * step and the emitters are stubbed.
 */
export class Blob extends Actor {
  public volume = 0

  public cur: number[] = []
  protected off: number[] = []

  protected override act(): boolean {
    notPorted('Blob.act diffusion')
  }

  public seed(cell: number, amount: number): void {
    notPorted('Blob.seed')
  }

  public override storeInBundle(bundle: Bundle): void {
    notPorted('Blob.storeInBundle')
  }

  public override restoreFromBundle(bundle: Bundle): void {
    notPorted('Blob.restoreFromBundle')
  }

  public tileDesc(): string | null {
    return null
  }
}
