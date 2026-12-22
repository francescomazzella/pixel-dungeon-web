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
import { INT_MAX } from '@/java/lang'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { PathFinder } from '@/watabou/utils/PathFinder'
import type { Callback } from '@/watabou/utils/misc'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { MagicMissile } from '@/pixeldungeon/effects/MagicMissile'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { Item } from '@/pixeldungeon/items/Item'
import { late } from '@/pixeldungeon/late'
import { Level } from '@/pixeldungeon/levels/Level'
import { Ballistica } from '@/pixeldungeon/mechanics/Ballistica'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { BArray } from '@/pixeldungeon/utils/BArray'
import { Wand } from './Wand'

/**
 * A flock of magic sheep round where the bolt lands: a wall that walks off
 * after a while.
 *
 * Upstream's Sheep is an inner class; here it is its own module, reached
 * through `late`, since this wand sits in Generator's WAND row and the
 * Generator is imported by Mob, which a sheep extends.
 */
export class WandOfFlock extends Wand {
  constructor() {
    super()

    this.name = 'Wand of Flock'
  }

  protected override onZap(target: number): void {
    let cell = target
    const level = this.power()

    const n = level + 2

    if (Actor.findChar(cell) !== null && Ballistica.distance > 2) {
      cell = Ballistica.trace[Ballistica.distance - 2]
    }

    const passable = BArray.or(Level.passable, Level.avoid, null)
    for (const actor of Actor.allActors()) {
      const ch = actor.asChar()
      if (ch !== null) {
        passable[ch.pos] = false
      }
    }

    PathFinder.buildDistanceMap(cell, passable, n)
    let dist = 0

    if (Actor.findChar(cell) !== null) {
      PathFinder.distance[cell] = INT_MAX
      dist = 1
    }

    const lifespan = level + 3

    // Upstream's labelled `continue sheepLabel`: each sheep takes the nearest
    // free cell, widening the ring only when the current one is full.
    sheepLabel: for (let i = 0; i < n; i++) {
      do {
        for (let j = 0; j < Level.LENGTH; j++) {
          if (PathFinder.distance[j] === dist) {
            const sheep = new late.Sheep()
            sheep.lifespan = lifespan
            sheep.pos = j
            GameScene.addMob(sheep)
            Dungeon.level.mobPress(sheep)

            CellEmitter.get(j)?.burst(Speck.factory(Speck.WOOL), 4)

            PathFinder.distance[j] = INT_MAX

            continue sheepLabel
          }
        }
        dist++
      } while (dist < n)
    }
  }

  protected override fx(cell: number, callback: Callback): void {
    const user = Item.curUser as Hero
    MagicMissile.wool(user.sprite!.parent!, user.pos, cell, callback)
    Sample.INSTANCE.play(Assets.SND_ZAP)
  }

  public override desc(): string {
    return 'A flick of this wand summons a flock of magic sheep, creating temporary impenetrable obstacle.'
  }
}

registerClass('com.watabou.pixeldungeon.items.wands.WandOfFlock', WandOfFlock)
