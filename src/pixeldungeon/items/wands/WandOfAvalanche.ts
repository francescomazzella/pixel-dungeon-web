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
import { skipped } from '@/java/notPorted'
import { idiv, INT_MAX } from '@/java/lang'
import { Camera } from '@/watabou/noosa/Camera'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Random } from '@/watabou/utils/Random'
import type { Callback } from '@/watabou/utils/misc'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { ResultDescriptions } from '@/pixeldungeon/ResultDescriptions'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Paralysis } from '@/pixeldungeon/actors/buffs/Paralysis'
import { Mob } from '@/pixeldungeon/actors/mobs/Mob'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { MagicMissile } from '@/pixeldungeon/effects/MagicMissile'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { Item } from '@/pixeldungeon/items/Item'
import { Level } from '@/pixeldungeon/levels/Level'
import { Ballistica } from '@/pixeldungeon/mechanics/Ballistica'
import { BArray } from '@/pixeldungeon/utils/BArray'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Wand } from './Wand'

/** Brings the ceiling down where it lands, hurting and stunning everything nearby. */
export class WandOfAvalanche extends Wand {
  constructor() {
    super()

    this.name = 'Wand of Avalanche'
    this.hitChars = false
  }

  protected override onZap(cell: number): void {
    Sample.INSTANCE.play(Assets.SND_ROCKS)

    const level = this.power()

    Ballistica.distance = Math.min(Ballistica.distance, 8 + level)

    const size = 1 + idiv(level, 3)
    PathFinder.buildDistanceMap(cell, BArray.not(Level.solid, null), size)

    let shake = 0
    for (let i = 0; i < Level.LENGTH; i++) {
      const d = PathFinder.distance[i]

      if (d < INT_MAX) {
        const ch = Actor.findChar(i)
        if (ch !== null) {
          ch.sprite?.flash()
          ch.damage(Random.IntRange(2, 6 + (size - d) * 2), this)

          if (ch.isAlive() && Random.Int(2 + d) === 0) {
            Buff.prolong(ch, Paralysis, Random.IntRange(2, 6))
          }
        }

        if (ch !== null && ch.isAlive()) {
          if (ch instanceof Mob) {
            Dungeon.level.mobPress(ch)
          } else {
            Dungeon.level.press(i, ch)
          }
        } else {
          Dungeon.level.press(i, null)
        }

        if (Dungeon.visible[i]) {
          CellEmitter.get(i)?.start(Speck.factory(Speck.ROCK), 0.07, 3 + (size - d))
          if (Level.water[i]) {
            // Upstream splashes the water it lands in; GameScene.ripple needs
            // the Ripple effect, which needs the Effects sheet. Neither is ported.
            skipped('WandOfAvalanche GameScene.ripple (needs Ripple)')
          }
          if (shake < size - d) {
            shake = size - d
          }
        }
      }

      // Upstream shakes inside the loop, once per cell -- kept as it is.
      Camera.main.shake(3, 0.07 * (3 + shake))
    }

    const user = Item.curUser as Hero
    if (!user.isAlive()) {
      Dungeon.fail(Utils.format(ResultDescriptions.WAND, this.name, Dungeon.depth))
      GLog.n('You killed yourself with your own Wand of Avalanche...')
    }
  }

  protected override fx(cell: number, callback: Callback): void {
    const user = Item.curUser as Hero
    MagicMissile.earth(user.sprite!.parent!, user.pos, cell, callback)
    Sample.INSTANCE.play(Assets.SND_ZAP)
  }

  public override desc(): string {
    return (
      'When a discharge of this wand hits a wall (or any other solid obstacle) it causes ' +
      'an avalanche of stones, damaging and stunning all creatures in the affected area.'
    )
  }
}

registerClass('com.watabou.pixeldungeon.items.wands.WandOfAvalanche', WandOfAvalanche)
