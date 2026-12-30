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
import { Paralysis } from '@/pixeldungeon/actors/buffs/Paralysis'
import type { BlobEmitter } from '@/pixeldungeon/effects/BlobEmitter'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { Blob } from './Blob'
import { text } from '@/pixeldungeon/content/Strings'

/** A yellow haze that holds whatever breathes it in place. */
export class ParalyticGas extends Blob {
  protected override evolve(): void {
    super.evolve()

    for (let i = 0; i < Blob.LENGTH; i++) {
      let ch: Char | null
      if (this.cur[i] > 0 && (ch = Actor.findChar(i)) !== null) {
        Buff.prolong(ch, Paralysis, Paralysis.duration(ch))
      }
    }
  }

  public override use(emitter: BlobEmitter): void {
    super.use(emitter)

    emitter.pour(Speck.factory(Speck.PARALYSIS), 0.6)
  }

  public override tileDesc(): string {
    return text('actors.blobs.ParalyticGas.tileDesc')
  }
}

registerClass('com.watabou.pixeldungeon.actors.blobs.ParalyticGas', ParalyticGas)
