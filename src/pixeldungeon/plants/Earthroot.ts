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
import { Camera } from '@/watabou/noosa/Camera'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { EarthParticle } from '@/pixeldungeon/effects/MagicMissile'
import { PotionOfParalyticGas } from '@/pixeldungeon/items/potions/PotionOfParalyticGas'
import { BuffIndicator } from '@/pixeldungeon/ui/BuffIndicator'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { bindLate } from '@/pixeldungeon/late'
import { Plant, Seed as PlantSeed } from './Plant'

const TXT_DESC = 'When a creature touches an Earthroot, its roots create a kind of natural armor around it.'

export class Earthroot extends Plant {
  constructor() {
    super()
    this.image = 5
    this.plantName = 'Earthroot'
  }

  public override activate(ch: Char | null): void {
    super.activate(ch)

    if (ch !== null) {
      const armor = Buff.affect(ch, Armor)
      if (armor !== null) {
        armor.levelValue = ch.HT
      }
    }

    if (Dungeon.visible[this.pos]) {
      CellEmitter.bottom(this.pos)?.start(EarthParticle.FACTORY, 0.05, 8)
      // Camera.main is declared non-null but is only set once a scene runs.
      // Activating a plant is game logic and happens with or without one, so
      // this is guarded like the emitters above it.
      Camera.main?.shake(1, 0.4)
    }
  }

  public override desc(): string {
    return TXT_DESC
  }
}

export class Seed extends PlantSeed {
  constructor() {
    super()
    this.plantName = 'Earthroot'

    this.name = 'seed of ' + this.plantName
    this.image = ItemSpriteSheet.SEED_EARTHROOT

    this.plantClass = Earthroot
    this.alchemyClass = PotionOfParalyticGas
  }

  public override desc(): string {
    return TXT_DESC
  }
}

/** Soaks up damage until it is used up -- and only while you stand still. */
export class Armor extends Buff {
  private static readonly STEP = 1

  private pos = 0
  /** Upstream calls this `level`; the name is taken here by the `level` method. */
  public levelValue = 0

  public override attachTo(target: Char): boolean {
    this.pos = target.pos
    return super.attachTo(target)
  }

  public override act(): boolean {
    if (this.target.pos !== this.pos) {
      this.detach()
    }
    this.spend(Armor.STEP)
    return true
  }

  public absorb(damage: number): number {
    if (damage >= this.levelValue) {
      this.detach()
      return damage - this.levelValue
    } else {
      this.levelValue -= damage
      return 0
    }
  }

  public level(value: number): void {
    if (this.levelValue < value) {
      this.levelValue = value
    }
  }

  public override icon(): number {
    return BuffIndicator.ARMOR
  }

  public override toString(): string {
    return 'Herbal armor'
  }

  private static readonly POS = 'pos'
  private static readonly LEVEL = 'level'

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(Armor.POS, this.pos)
    bundle.put(Armor.LEVEL, this.levelValue)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.pos = bundle.getInt(Armor.POS)
    this.levelValue = bundle.getInt(Armor.LEVEL)
  }
}

// Hero reaches the herbal armour through `late`; see late.ts.
bindLate('EarthrootArmor', Armor)

registerClass('com.watabou.pixeldungeon.plants.Earthroot', Earthroot)
registerClass('com.watabou.pixeldungeon.plants.Earthroot$Seed', Seed)
registerClass('com.watabou.pixeldungeon.plants.Earthroot$Armor', Armor)
