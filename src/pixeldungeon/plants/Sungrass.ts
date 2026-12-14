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
import type { Bundle } from '@/watabou/utils/Bundle'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { ShaftParticle } from '@/pixeldungeon/effects/particles/ShaftParticle'
import { PotionOfHealing } from '@/pixeldungeon/items/potions/PotionOfHealing'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { Plant, Seed as PlantSeed } from './Plant'

const TXT_DESC = "Sungrass is renowned for its sap's healing properties."

export class Sungrass extends Plant {
  constructor() {
    super()
    this.image = 4
    this.plantName = 'Sungrass'
  }

  public override activate(ch: Char | null): void {
    super.activate(ch)

    if (ch !== null) {
      Buff.affect(ch, Health)
    }

    if (Dungeon.visible[this.pos]) {
      CellEmitter.get(this.pos)?.start(ShaftParticle.FACTORY, 0.2, 3)
    }
  }

  public override desc(): string {
    return TXT_DESC
  }
}

export class Seed extends PlantSeed {
  constructor() {
    super()
    this.plantName = 'Sungrass'

    this.name = 'seed of ' + this.plantName
    this.image = ItemSpriteSheet.SEED_SUNGRASS

    this.plantClass = Sungrass
    this.alchemyClass = PotionOfHealing
  }

  public override desc(): string {
    return TXT_DESC
  }
}

/** Heals a tenth of full health every few turns -- but only while you stand still. */
export class Health extends Buff {
  private static readonly STEP = 5

  private pos = 0

  public override attachTo(target: Char): boolean {
    this.pos = target.pos
    return super.attachTo(target)
  }

  public override act(): boolean {
    if (this.target.pos !== this.pos || this.target.HP >= this.target.HT) {
      this.detach()
    } else {
      this.target.HP = Math.min(this.target.HT, this.target.HP + idiv(this.target.HT, 10))
      this.target.sprite?.emitter()?.burst(Speck.factory(Speck.HEALING), 1)
    }
    this.spend(Health.STEP)
    return true
  }

  public override icon(): number {
    return BuffIndicator.HEALING
  }

  public override toString(): string {
    return 'Herbal healing'
  }

  private static readonly POS = 'pos'

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(Health.POS, this.pos)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.pos = bundle.getInt(Health.POS)
  }
}

registerClass('com.watabou.pixeldungeon.plants.Sungrass', Sungrass)
registerClass('com.watabou.pixeldungeon.plants.Sungrass$Seed', Seed)
registerClass('com.watabou.pixeldungeon.plants.Sungrass$Health', Health)
