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
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Burning } from '@/pixeldungeon/actors/buffs/Burning'
import type { BlobEmitter } from '@/pixeldungeon/effects/BlobEmitter'
import { FlameParticle } from '@/pixeldungeon/effects/particles/FlameParticle'
import { Level } from '@/pixeldungeon/levels/Level'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { Blob } from './Blob'
import { text } from '@/pixeldungeon/content/Strings'

/**
 * Fire, which does not diffuse like a gas: it burns down where it stands and
 * jumps to any flammable neighbour.
 */
export class Fire extends Blob {
  protected override evolve(): void {
    const flamable = Level.flamable
    const WIDTH = Blob.WIDTH

    const from = WIDTH + 1
    const to = Level.LENGTH - WIDTH - 1

    let observe = false

    for (let pos = from; pos < to; pos++) {
      let fire: number

      if (this.cur[pos] > 0) {
        this.burn(pos)

        fire = this.cur[pos] - 1
        if (fire <= 0 && flamable[pos]) {
          const oldTile = Dungeon.level.map[pos]
          Dungeon.level.destroy(pos)

          observe = true
          GameScene.updateMapCell(pos)
          if (Dungeon.visible[pos]) {
            GameScene.discoverTile(pos, oldTile)
          }
        }
      } else {
        if (
          flamable[pos] &&
          (this.cur[pos - 1] > 0 ||
            this.cur[pos + 1] > 0 ||
            this.cur[pos - WIDTH] > 0 ||
            this.cur[pos + WIDTH] > 0)
        ) {
          fire = 4
          this.burn(pos)
        } else {
          fire = 0
        }
      }

      this.volume += this.off[pos] = fire
    }

    if (observe) {
      Dungeon.observe()
    }
  }

  private burn(pos: number): void {
    const ch: Char | null = Actor.findChar(pos)
    if (ch !== null) {
      Buff.affect(ch, Burning)?.reignite(ch)
    }

    const heap = Dungeon.level.heaps.get(pos)
    if (heap !== null) {
      heap.burn()
    }
  }

  /** Unlike other blobs, fire only takes in a cell that is not already alight. */
  public override seed(cell: number, amount: number): void {
    if (this.cur[cell] === 0) {
      this.volume += amount
      this.cur[cell] = amount
    }
  }

  public override use(emitter: BlobEmitter): void {
    super.use(emitter)
    emitter.start(FlameParticle.FACTORY, 0.03, 0)
  }

  public override tileDesc(): string {
    return text('actors.blobs.Fire.tileDesc')
  }
}

registerClass('com.watabou.pixeldungeon.actors.blobs.Fire', Fire)
