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

import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Bestiary } from '@/pixeldungeon/actors/mobs/Bestiary'
import { Mob } from '@/pixeldungeon/actors/mobs/Mob'
import { WandOfBlink } from '@/pixeldungeon/items/wands/WandOfBlink'
import { Level } from '@/pixeldungeon/levels/Level'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'

const DELAY = 2

/**
 * Upstream's `DUMMY = new Mob() {}`: a placeholder that holds each chosen cell
 * while the rest are picked. Made on first use, so loading this module does
 * not construct a Mob.
 */
let dummy: Mob | null = null

/** 0x770088 */
export class SummoningTrap {
  private constructor() {}

  /** Brings one to three of the floor's monsters in around the trap, awake. */
  public static trigger(pos: number, c: Char | null): void {
    if (Dungeon.bossLevel()) {
      return
    }

    if (c !== null) {
      Actor.occupyCell(c)
    }

    let nMobs = 1
    if (Random.Int(2) === 0) {
      nMobs++
      if (Random.Int(2) === 0) {
        nMobs++
      }
    }

    const candidates: number[] = []

    for (const d of Level.NEIGHBOURS8) {
      const p = pos + d
      if (Actor.findChar(p) === null && (Level.passable[p] || Level.avoid[p])) {
        candidates.push(p)
      }
    }

    dummy ??= new (class extends Mob {})()

    const respawnPoints: number[] = []

    while (nMobs > 0 && candidates.length > 0) {
      const index = Random.index(candidates)

      dummy.pos = candidates[index]
      Actor.occupyCell(dummy)

      respawnPoints.push(candidates.splice(index, 1)[0])
      nMobs--
    }

    for (const point of respawnPoints) {
      const mob = Bestiary.mob(Dungeon.depth)
      mob.state = mob.WANDERING
      GameScene.addMobDelayed(mob, DELAY)
      WandOfBlink.appear(mob, point)
    }
  }
}
