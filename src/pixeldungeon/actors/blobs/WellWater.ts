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
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Journal } from '@/pixeldungeon/Journal'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { Item } from '@/pixeldungeon/items/Item'
import { bindLate, late, optionalLate } from '@/pixeldungeon/late'
import { Level } from '@/pixeldungeon/levels/Level'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { Blob } from './Blob'

/**
 * The water of a magic well: one cell, which a sip or a thrown item spends.
 *
 * The three waters are reached through `optionalLate`: they extend this
 * class, and a water whose module never loaded can be neither the instance in
 * hand nor a blob on the level.
 */
export class WellWater extends Blob {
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
      const awareness = optionalLate('WaterOfAwareness')
      const health = optionalLate('WaterOfHealth')
      const transmutation = optionalLate('WaterOfTransmutation')
      if (awareness !== null && this instanceof awareness) {
        Journal.add('WELL_OF_AWARENESS')
      } else if (health !== null && this instanceof health) {
        Journal.add('WELL_OF_HEALTH')
      } else if (transmutation !== null && this instanceof transmutation) {
        Journal.add('WELL_OF_TRANSMUTATION')
      }
    }
  }

  protected affect(): boolean {
    let heap

    const hero = Dungeon.hero as Hero
    if (this.pos === hero.pos && this.affectHero(hero)) {
      this.volume = this.off[this.pos] = this.cur[this.pos] = 0
      return true
    } else if ((heap = Dungeon.level.heaps.get(this.pos)) !== null) {
      const oldItem = heap.peek() as Item
      const newItem = this.affectItem(oldItem)

      if (newItem !== null) {
        if (newItem === oldItem) {
          // changed in place
        } else if (oldItem.getQuantity() > 1) {
          oldItem.setQuantity(oldItem.getQuantity() - 1)
          heap.drop(newItem)
        } else {
          heap.replace(oldItem, newItem)
        }

        heap.sprite?.link()
        this.volume = this.off[this.pos] = this.cur[this.pos] = 0

        return true
      } else {
        let newPlace: number
        do {
          newPlace = this.pos + Level.NEIGHBOURS8[Random.Int(8)]
        } while (!Level.passable[newPlace] && !Level.avoid[newPlace])
        Dungeon.level.drop(heap.pickUp(), newPlace).sprite?.drop(this.pos)

        return false
      }
    } else {
      return false
    }
  }

  protected affectHero(_hero: Hero): boolean {
    return false
  }

  protected affectItem(_item: Item): Item | null {
    return null
  }

  /** Upstream's `seed`: the well is one cell, so seeding moves it. */
  public override seed(cell: number, amount: number): void {
    this.cur[this.pos] = 0
    this.pos = cell
    this.volume = this.cur[this.pos] = amount
  }

  public static affectCell(cell: number): void {
    const waters = [
      optionalLate('WaterOfHealth'),
      optionalLate('WaterOfAwareness'),
      optionalLate('WaterOfTransmutation'),
    ]

    for (const waterClass of waters) {
      if (waterClass === null) {
        continue
      }
      const water = Dungeon.level.blobs.get(waterClass) as WellWater | undefined
      if (water !== undefined && water.volume > 0 && water.pos === cell && water.affect()) {
        Level.set(cell, Terrain.EMPTY_WELL)
        late.GameScene.updateMapCell(cell)

        return
      }
    }
  }
}

registerClass('com.watabou.pixeldungeon.actors.blobs.WellWater', WellWater)
bindLate('WellWater', WellWater)
