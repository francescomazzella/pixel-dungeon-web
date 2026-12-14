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
import type { Char } from '@/pixeldungeon/actors/Char'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Mob } from '@/pixeldungeon/actors/mobs/Mob'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { PotionOfMindVision } from '@/pixeldungeon/items/potions/PotionOfMindVision'
import { ScrollOfTeleportation } from '@/pixeldungeon/items/scrolls/ScrollOfTeleportation'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { Plant, Seed as PlantSeed } from './Plant'

const TXT_DESC = 'Touching a Fadeleaf will teleport any creature to a random place on the current level.'

export class Fadeleaf extends Plant {
  constructor() {
    super()
    this.image = 6
    this.plantName = 'Fadeleaf'
  }

  public override activate(ch: Char | null): void {
    super.activate(ch)

    if (ch instanceof Hero) {
      ScrollOfTeleportation.teleportHero(ch)
      ch.curAction = null
    } else if (ch instanceof Mob) {
      let count = 10
      let newPos: number
      do {
        newPos = Dungeon.level.randomRespawnCell()
        if (count-- <= 0) {
          break
        }
      } while (newPos === -1)

      if (newPos !== -1) {
        ch.pos = newPos
        ch.sprite?.place(ch.pos)
        if (ch.sprite !== null) {
          ch.sprite.visible = Dungeon.visible[this.pos]
        }
      }
    }

    if (Dungeon.visible[this.pos]) {
      CellEmitter.get(this.pos)?.start(Speck.factory(Speck.LIGHT), 0.2, 3)
    }
  }

  public override desc(): string {
    return TXT_DESC
  }
}

export class Seed extends PlantSeed {
  constructor() {
    super()
    this.plantName = 'Fadeleaf'

    this.name = 'seed of ' + this.plantName
    this.image = ItemSpriteSheet.SEED_FADELEAF

    this.plantClass = Fadeleaf
    this.alchemyClass = PotionOfMindVision
  }

  public override desc(): string {
    return TXT_DESC
  }
}

registerClass('com.watabou.pixeldungeon.plants.Fadeleaf', Fadeleaf)
registerClass('com.watabou.pixeldungeon.plants.Fadeleaf$Seed', Seed)
