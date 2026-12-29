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
import { idiv } from '@/java/lang'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Poison } from '@/pixeldungeon/actors/buffs/Poison'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { PoisonParticle } from '@/pixeldungeon/effects/particles/PoisonParticle'
import { PotionOfToxicGas } from '@/pixeldungeon/items/potions/PotionOfToxicGas'
import { Plant, Seed as PlantSeed } from './Plant'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_DESC = (): string => text('plants.Sorrowmoss.TXT_DESC')

export class Sorrowmoss extends Plant {
  constructor() {
    super()
    this.image = 2
    this.plantName = 'Sorrowmoss'
  }

  public override activate(ch: Char | null): void {
    super.activate(ch)

    if (ch !== null) {
      Buff.affect(ch, Poison)?.set(Poison.durationFactor(ch) * (4 + idiv(Dungeon.depth, 2)))
    }

    if (Dungeon.visible[this.pos]) {
      CellEmitter.center(this.pos)?.burst(PoisonParticle.SPLASH, 3)
    }
  }

  public override desc(): string {
    return TXT_DESC()
  }
}

export class Seed extends PlantSeed {
  constructor() {
    super()
    this.useDef('plants.Sorrowmoss.Seed')
    this.plantName = 'Sorrowmoss'

    this.name = 'seed of ' + this.plantName

    this.plantClass = Sorrowmoss
    this.alchemyClass = PotionOfToxicGas
  }

  public override desc(): string {
    return TXT_DESC()
  }
}

registerClass('com.watabou.pixeldungeon.plants.Sorrowmoss', Sorrowmoss)
registerClass('com.watabou.pixeldungeon.plants.Sorrowmoss$Seed', Seed)
