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
import { toInt } from '@/java/lang'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Random } from '@/watabou/utils/Random'
import { Challenges } from '@/pixeldungeon/Challenges'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { LeafParticle } from '@/pixeldungeon/effects/particles/LeafParticle'
import { late, optionalLate } from '@/pixeldungeon/late'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { Level } from '../Level'
import { Terrain } from '../Terrain'

/**
 * Walking through tall grass flattens it — which opens a line of sight — and
 * can shake loose a seed or a dewdrop.
 *
 * A ring of herbalism makes both likelier; a degraded one stops them entirely.
 *
 * Not ported: the seed, which needs the plants package, and the Warden
 * rogue's barkskin.
 */
export class HighGrass {
  private constructor() {}

  public static trample(level: Level, pos: number, ch: Char | null): void {
    Level.set(pos, Terrain.GRASS)
    GameScene.updateMapCell(pos)

    if (!Dungeon.isChallenged(Challenges.NO_HERBALISM)) {
      let herbalismLevel = 0
      if (ch !== null) {
        const Herbalism = optionalLate('Herbalism')
        const herbalism = Herbalism === null ? null : ch.buff(Herbalism)
        if (herbalism !== null) {
          herbalismLevel = herbalism.level
        }
      }

      // Seed
      if (herbalismLevel >= 0 && Random.Int(18) <= Random.Int(herbalismLevel + 1)) {
        // Generator comes through `late`, as it does in Level itself: a value
        // import here would put Level -> HighGrass -> Generator inside Actor's
        // own import graph and catch Buff mid-definition.
        level.drop(late.Generator.random('SEED'), pos).sprite?.drop()
      }

      // Dew. Dewdrop comes through `late` -- it extends Item, and Level is on
      // Item's own import path, so a direct import would close the cycle
      // described in late.ts.
      const Dewdrop = optionalLate('Dewdrop')
      if (Dewdrop !== null && herbalismLevel >= 0 && Random.Int(6) <= Random.Int(herbalismLevel + 1)) {
        level.drop(new Dewdrop(), pos).sprite?.drop()
      }
    }

    let leaves = 4

    // A warden is armoured by the grass he walks through. Hero and Barkskin
    // come through `late`: level features sit beneath the actors.
    if (ch instanceof late.Hero && ch.subClass === 'WARDEN') {
      late.Buff.affect(ch, late.Barkskin)?.setLevel(toInt(ch.HT / 3))
      leaves = 8
    }

    CellEmitter.get(pos)?.burst(LeafParticle.LEVEL_SPECIFIC, leaves)
    Dungeon.observe()
  }
}
