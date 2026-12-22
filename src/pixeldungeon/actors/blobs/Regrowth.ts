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
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Roots } from '@/pixeldungeon/actors/buffs/Roots'
import type { BlobEmitter } from '@/pixeldungeon/effects/BlobEmitter'
import { LeafParticle } from '@/pixeldungeon/effects/particles/LeafParticle'
import { bindLate, late } from '@/pixeldungeon/late'
import { Level } from '@/pixeldungeon/levels/Level'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { Blob } from './Blob'

/**
 * The wand of regrowth's burst of life: it spreads like a gas, turns bare and
 * burnt floor to grass as it goes, and roots whatever it touches.
 */
export class Regrowth extends Blob {
  protected override evolve(): void {
    super.evolve()

    if (this.volume > 0) {
      let mapUpdated = false
      for (let i = 0; i < Blob.LENGTH; i++) {
        if (this.off[i] > 0) {
          const c = Dungeon.level.map[i]
          let c1 = c
          if (c === Terrain.EMPTY || c === Terrain.EMBERS || c === Terrain.EMPTY_DECO) {
            c1 = this.cur[i] > 9 ? Terrain.HIGH_GRASS : Terrain.GRASS
          } else if (c === Terrain.GRASS && this.cur[i] > 9) {
            c1 = Terrain.HIGH_GRASS
          }

          if (c1 !== c) {
            // As upstream: c1 only decides whether the cell changes, and it
            // always becomes tall grass.
            Level.set(i, Terrain.HIGH_GRASS)
            mapUpdated = true

            late.GameScene.updateMapCell(i)
            if (Dungeon.visible[i]) {
              late.GameScene.discoverTile(i, c)
            }
          }

          const ch = Actor.findChar(i)
          if (ch !== null) {
            Buff.prolong(ch, Roots, Actor.TICK)
          }
        }
      }

      if (mapUpdated) {
        Dungeon.observe()
      }
    }
  }

  public override use(emitter: BlobEmitter): void {
    super.use(emitter)
    emitter.start(LeafParticle.LEVEL_SPECIFIC, 0.2, 0)
  }
}

registerClass('com.watabou.pixeldungeon.actors.blobs.Regrowth', Regrowth)
bindLate('Regrowth', Regrowth)
