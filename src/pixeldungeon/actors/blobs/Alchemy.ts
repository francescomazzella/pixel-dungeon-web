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
import type { Bundle } from '@/watabou/utils/Bundle'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Journal } from '@/pixeldungeon/Journal'
import type { BlobEmitter } from '@/pixeldungeon/effects/BlobEmitter'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { bindLate } from '@/pixeldungeon/late'
import { Blob } from './Blob'

/**
 * The alchemy pot's contents: a single cell of bubbling liquid that never
 * spreads. Seeds dropped in it are brewed by `transmute`.
 */
export class Alchemy extends Blob {
  protected pos = 0

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)

    for (let i = 0; i < Blob.LENGTH; i++) {
      if (this.cur[i] > 0) {
        this.pos = i
        break
      }
    }
  }

  protected override evolve(): void {
    this.volume = this.off[this.pos] = this.cur[this.pos]

    if (Dungeon.visible[this.pos]) {
      Journal.add('ALCHEMY')
    }
  }

  /** Upstream's `seed`: the pot is one cell, so seeding moves it. */
  public override seed(cell: number, amount: number): void {
    this.cur[this.pos] = 0
    this.pos = cell
    this.volume = this.cur[this.pos] = amount
  }

  public static transmute(cell: number): void {
    const heap = Dungeon.level.heaps.get(cell)
    if (heap !== null) {
      const result = heap.transmute()
      if (result !== null) {
        Dungeon.level.drop(result, cell).sprite?.drop(cell)
      }
    }
  }

  public override use(emitter: BlobEmitter): void {
    super.use(emitter)
    emitter.start(Speck.factory(Speck.BUBBLE), 0.4, 0)
  }
}

registerClass('com.watabou.pixeldungeon.actors.blobs.Alchemy', Alchemy)
bindLate('Alchemy', Alchemy)
