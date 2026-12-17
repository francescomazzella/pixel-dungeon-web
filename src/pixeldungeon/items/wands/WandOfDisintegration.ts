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

import { idiv } from '@/java/lang'
import { registerClass } from '@/java/registry'
import { bindLate } from '@/pixeldungeon/late'
import type { Callback } from '@/watabou/utils/misc'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { DungeonTilemap } from '@/pixeldungeon/DungeonTilemap'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Char } from '@/pixeldungeon/actors/Char'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { DeathRay } from '@/pixeldungeon/effects/DeathRay'
import { PurpleParticle } from '@/pixeldungeon/effects/particles/PurpleParticle'
import { Level } from '@/pixeldungeon/levels/Level'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { Ballistica } from '@/pixeldungeon/mechanics/Ballistica'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { Item } from '../Item'
import { Wand } from './Wand'

/**
 * A beam that passes through everything in its path -- doors and signs are
 * destroyed, tall grass is cut down -- and hits harder the more it catches,
 * since each target raises the effective level for all of them.
 */
export class WandOfDisintegration extends Wand {
  constructor() {
    super()

    this.name = 'Wand of Disintegration'
    this.hitChars = false
  }

  protected override onZap(_cell: number): void {
    let terrainAffected = false

    const level = this.power()
    const maxDistance = this.distance()
    Ballistica.distance = Math.min(Ballistica.distance, maxDistance)

    const chars: Char[] = []

    for (let i = 1; i < Ballistica.distance; i++) {
      const c = Ballistica.trace[i]

      const ch = Actor.findChar(c)
      if (ch !== null) {
        chars.push(ch)
      }

      const terr = Dungeon.level.map[c]
      if (terr === Terrain.DOOR || terr === Terrain.SIGN) {
        Dungeon.level.destroy(c)
        GameScene.updateMapCell(c)
        terrainAffected = true
      } else if (terr === Terrain.HIGH_GRASS) {
        Level.set(c, Terrain.GRASS)
        GameScene.updateMapCell(c)
        terrainAffected = true
      }

      CellEmitter.center(c)?.burst(PurpleParticle.BURST, Random.IntRange(1, 2))
    }

    if (terrainAffected) {
      Dungeon.observe()
    }

    // Every creature caught in the beam makes it worse for all of them.
    const lvl = level + chars.length
    const dmgMin = lvl
    const dmgMax = 8 + idiv(lvl * lvl, 3)

    for (const ch of chars) {
      ch.damage(Random.NormalIntRange(dmgMin, dmgMax), this)
      ch.sprite?.centerEmitter()?.burst(PurpleParticle.BURST, Random.IntRange(1, 2))
      ch.sprite?.flash()
    }
  }

  private distance(): number {
    return this.getLevel() + 4
  }

  protected override fx(cell: number, callback: Callback): void {
    const end = Ballistica.trace[Math.min(Ballistica.distance, this.distance()) - 1]
    const sprite = Item.curUser?.sprite
    sprite?.parent?.add(new DeathRay(sprite.center(), DungeonTilemap.tileCenterToWorld(end)))
    callback.call()
  }

  public override desc(): string {
    return (
      'This wand emits a beam of destructive energy, which pierces all creatures in its way. ' +
      'The more targets it hits, the more damage it inflicts to each of them.'
    )
  }
}

registerClass('com.watabou.pixeldungeon.items.wands.WandOfDisintegration', WandOfDisintegration)

bindLate('WandOfDisintegration', WandOfDisintegration)
