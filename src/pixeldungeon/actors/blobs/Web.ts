/*
 * Pixel Dungeon
 * Copyright (C) 2012-2015 Oleg Dolya
 * Copyright (C) 2026 Pixel Dungeon Web contributors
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
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Roots } from '@/pixeldungeon/actors/buffs/Roots'
import type { BlobEmitter } from '@/pixeldungeon/effects/BlobEmitter'
import { WebParticle } from '@/pixeldungeon/effects/particles/WebParticle'
import { Blob } from './Blob'
import { text } from '@/pixeldungeon/content/Strings'

/**
 * Spun across a cell to hold whatever walks into it.
 *
 * Unlike a gas it does not spread: it only thins, one unit per turn, and roots
 * anything standing in what is left.
 */
export class Web extends Blob {
  protected override evolve(): void {
    for (let i = 0; i < Blob.LENGTH; i++) {
      const offv = this.cur[i] > 0 ? this.cur[i] - 1 : 0
      this.off[i] = offv

      if (offv > 0) {
        this.volume += offv

        const ch: Char | null = Actor.findChar(i)
        if (ch !== null) {
          Buff.prolong(ch, Roots, Actor.TICK)
        }
      }
    }
  }

  public override use(emitter: BlobEmitter): void {
    super.use(emitter)
    emitter.pour(WebParticle.FACTORY, 0.4)
  }

  /** Upstream's `seed`: laid at a strength, never added to a thicker patch. */
  public override seed(cell: number, amount: number): void {
    const diff = amount - this.cur[cell]
    if (diff > 0) {
      this.cur[cell] = amount
      this.volume += diff
    }
  }

  public override tileDesc(): string {
    return text('actors.blobs.Web.tileDesc')
  }
}

registerClass('com.watabou.pixeldungeon.actors.blobs.Web', Web)
