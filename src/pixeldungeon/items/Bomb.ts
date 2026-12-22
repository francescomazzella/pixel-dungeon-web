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
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Random } from '@/watabou/utils/Random'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { ResultDescriptions } from '@/pixeldungeon/ResultDescriptions'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Paralysis } from '@/pixeldungeon/actors/buffs/Paralysis'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { BlastParticle } from '@/pixeldungeon/effects/particles/BlastParticle'
import { SmokeParticle } from '@/pixeldungeon/effects/particles/SmokeParticle'
import { Item } from '@/pixeldungeon/items/Item'
import { bindLate, late } from '@/pixeldungeon/late'
import { Level } from '@/pixeldungeon/levels/Level'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'

/** Thrown, it bursts where it lands: it hurts and stuns all round, and blasts away what burns. */
export class Bomb extends Item {
  constructor() {
    super()

    this.name = 'bomb'
    this.image = ItemSpriteSheet.BOMB
    this.defaultAction = Item.AC_THROW
    this.stackable = true
  }

  protected override onThrow(cell: number): void {
    if (Level.pit[cell]) {
      super.onThrow(cell)
    } else {
      Sample.INSTANCE.play(Assets.SND_BLAST, 2)

      if (Dungeon.visible[cell]) {
        CellEmitter.center(cell)?.burst(BlastParticle.FACTORY, 30)
      }

      let terrainAffected = false
      for (const n of Level.NEIGHBOURS9) {
        const c = cell + n
        if (c >= 0 && c < Level.LENGTH) {
          if (Dungeon.visible[c]) {
            CellEmitter.get(c)?.burst(SmokeParticle.FACTORY, 4)
          }

          if (Level.flamable[c]) {
            Dungeon.level.destroy(c)
            late.GameScene.updateMapCell(c)
            terrainAffected = true
          }

          const ch = Actor.findChar(c)
          if (ch !== null) {
            const dmg = Random.IntBetween(1 + Dungeon.depth, 10 + Dungeon.depth * 2) - Random.Int(ch.dr())
            if (dmg > 0) {
              ch.damage(dmg, this)
              if (ch.isAlive()) {
                Buff.prolong(ch, Paralysis, 2)
              } else if (ch === Dungeon.hero) {
                Dungeon.fail(Utils.format(ResultDescriptions.BOMB, Dungeon.depth))
                GLog.n('You killed yourself with a bomb...')
              }
            }
          }
        }
      }

      if (terrainAffected) {
        Dungeon.observe()
      }
    }
  }

  public override isUpgradable(): boolean {
    return false
  }

  public override isIdentified(): boolean {
    return true
  }

  public override random(): Item {
    this.quantity = Random.IntRange(1, 3)
    return this
  }

  public override price(): number {
    return 10 * this.quantity
  }

  public override info(): string {
    return 'This is a relatively small bomb, filled with black powder. Conveniently, its fuse is lit automatically when the bomb is thrown.'
  }
}

registerClass('com.watabou.pixeldungeon.items.Bomb', Bomb)
bindLate('Bomb', Bomb)
