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

import { Badges } from '@/pixeldungeon/Badges'
import { idiv } from '@/java/lang'
import { skipped } from '@/java/notPorted'
import { registerClass } from '@/java/registry'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { ResultDescriptions } from '@/pixeldungeon/ResultDescriptions'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Char } from '@/pixeldungeon/actors/Char'
import type { Doom } from '@/pixeldungeon/actors/hero/Hero'
import type { BlobEmitter } from '@/pixeldungeon/effects/BlobEmitter'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Blob } from './Blob'
import { ParalyticGas } from './ParalyticGas'
import { text } from '@/pixeldungeon/content/Strings'

/** A green cloud that poisons whatever stands in it, and cancels paralytic gas. */
export class ToxicGas extends Blob implements Doom {
  protected override evolve(): void {
    super.evolve()

    const levelDamage = 5 + Dungeon.depth * 5

    for (let i = 0; i < Blob.LENGTH; i++) {
      let ch: Char | null
      if (this.cur[i] > 0 && (ch = Actor.findChar(i)) !== null) {
        let damage = idiv(ch.HT + levelDamage, 40)
        if (Random.Int(40) < (ch.HT + levelDamage) % 40) {
          damage++
        }

        ch.damage(damage, this)
      }
    }

    // Upstream's mutual cancellation, quirk included: `cur` here is still the
    // map act() is about to swap out for the one evolve() just built, so
    // zeroing a toxic cell only ever reaches this blob's volume. Zeroing a
    // paralytic one does land, because that blob has not acted yet.
    const blob = Dungeon.level.blobs.get(ParalyticGas)
    if (blob !== undefined) {
      const par = blob.cur

      for (let i = 0; i < Blob.LENGTH; i++) {
        const t = this.cur[i]
        const p = par[i]

        if (p >= t) {
          this.volume -= t
          this.cur[i] = 0
        } else {
          blob.volume -= p
          par[i] = 0
        }
      }
    }
  }

  public override use(emitter: BlobEmitter): void {
    super.use(emitter)

    emitter.pour(Speck.factory(Speck.TOXIC), 0.6)
  }

  public override tileDesc(): string {
    return text('actors.blobs.ToxicGas.tileDesc')
  }

  public onDeath(): void {
    Badges.validateDeathFromGas()

    Dungeon.fail(Utils.format(ResultDescriptions.GAS, Dungeon.depth))
    GLog.n(text('actors.blobs.ToxicGas.onDeath.log1'))
  }
}

registerClass('com.watabou.pixeldungeon.actors.blobs.ToxicGas', ToxicGas)
