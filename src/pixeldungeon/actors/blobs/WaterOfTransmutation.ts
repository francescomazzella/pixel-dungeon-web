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
import { Journal } from '@/pixeldungeon/Journal'
import type { BlobEmitter } from '@/pixeldungeon/effects/BlobEmitter'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { Generator } from '@/pixeldungeon/items/Generator'
import type { Item } from '@/pixeldungeon/items/Item'
import { Potion } from '@/pixeldungeon/items/potions/Potion'
import { PotionOfMight } from '@/pixeldungeon/items/potions/PotionOfMight'
import { PotionOfStrength } from '@/pixeldungeon/items/potions/PotionOfStrength'
import { Ring } from '@/pixeldungeon/items/rings/Ring'
import { Scroll } from '@/pixeldungeon/items/scrolls/Scroll'
import { ScrollOfEnchantment } from '@/pixeldungeon/items/scrolls/ScrollOfEnchantment'
import { ScrollOfUpgrade } from '@/pixeldungeon/items/scrolls/ScrollOfUpgrade'
import { Wand } from '@/pixeldungeon/items/wands/Wand'
import { BattleAxe } from '@/pixeldungeon/items/weapon/melee/BattleAxe'
import { Dagger } from '@/pixeldungeon/items/weapon/melee/Dagger'
import { Glaive } from '@/pixeldungeon/items/weapon/melee/Glaive'
import { Knuckles } from '@/pixeldungeon/items/weapon/melee/Knuckles'
import { Longsword } from '@/pixeldungeon/items/weapon/melee/Longsword'
import { Mace } from '@/pixeldungeon/items/weapon/melee/Mace'
import { MeleeWeapon } from '@/pixeldungeon/items/weapon/melee/MeleeWeapon'
import { Quarterstaff } from '@/pixeldungeon/items/weapon/melee/Quarterstaff'
import { Spear } from '@/pixeldungeon/items/weapon/melee/Spear'
import { Sword } from '@/pixeldungeon/items/weapon/melee/Sword'
import { WarHammer } from '@/pixeldungeon/items/weapon/melee/WarHammer'
import { bindLate } from '@/pixeldungeon/late'
import { Seed as PlantSeed } from '@/pixeldungeon/plants/Plant'
import { WellWater } from './WellWater'

/**
 * Turns an item thrown in into another of its kind. Melee weapons swap with a
 * fixed partner of the same tier (keeping level, enchantment and curse);
 * strength and might, upgrade and enchantment swap with each other; anything
 * else of a kind becomes a random different one.
 */
export class WaterOfTransmutation extends WellWater {
  protected override affectItem(item: Item): Item | null {
    let result: Item | null
    if (item instanceof MeleeWeapon) {
      result = this.changeWeapon(item)
    } else if (item instanceof Scroll) {
      result = this.changeScroll(item)
    } else if (item instanceof Potion) {
      result = this.changePotion(item)
    } else if (item instanceof Ring) {
      result = this.changeRing(item)
    } else if (item instanceof Wand) {
      result = this.changeWand(item)
    } else if (item instanceof PlantSeed) {
      result = this.changeSeed(item)
    } else {
      result = null
    }

    if (result !== null) {
      Journal.remove('WELL_OF_TRANSMUTATION')
    }

    return result
  }

  public override use(emitter: BlobEmitter): void {
    super.use(emitter)
    emitter.start(Speck.factory(Speck.CHANGE), 0.2, 0)
  }

  private changeWeapon(w: MeleeWeapon): MeleeWeapon | null {
    let n: MeleeWeapon | null = null

    if (w instanceof Knuckles) {
      n = new Dagger()
    } else if (w instanceof Dagger) {
      n = new Knuckles()
    } else if (w instanceof Spear) {
      n = new Quarterstaff()
    } else if (w instanceof Quarterstaff) {
      n = new Spear()
    } else if (w instanceof Sword) {
      n = new Mace()
    } else if (w instanceof Mace) {
      n = new Sword()
    } else if (w instanceof Longsword) {
      n = new BattleAxe()
    } else if (w instanceof BattleAxe) {
      n = new Longsword()
    } else if (w instanceof Glaive) {
      n = new WarHammer()
    } else if (w instanceof WarHammer) {
      n = new Glaive()
    }

    if (n !== null) {
      const level = w.getLevel()
      if (level > 0) {
        n.upgradeBy(level)
      } else if (level < 0) {
        n.degradeBy(-level)
      }

      if (w.isEnchanted()) {
        n.enchant()
      }

      n.levelKnown = w.levelKnown
      n.cursedKnown = w.cursedKnown
      n.cursed = w.cursed

      Journal.remove('WELL_OF_TRANSMUTATION')

      return n
    } else {
      return null
    }
  }

  private changeRing(r: Ring): Ring {
    let n: Ring
    do {
      n = Generator.random('RING') as Ring
    } while (n.constructor === r.constructor)

    n.setLevel(0)

    const level = r.getLevel()
    if (level > 0) {
      n.upgradeBy(level)
    } else if (level < 0) {
      n.degradeBy(-level)
    }

    n.levelKnown = r.levelKnown
    n.cursedKnown = r.cursedKnown
    n.cursed = r.cursed

    return n
  }

  private changeWand(w: Wand): Wand {
    let n: Wand
    do {
      n = Generator.random('WAND') as Wand
    } while (n.constructor === w.constructor)

    n.setLevel(0)
    n.upgradeBy(w.getLevel())

    n.levelKnown = w.levelKnown
    n.cursedKnown = w.cursedKnown
    n.cursed = w.cursed

    return n
  }

  private changeSeed(s: PlantSeed): PlantSeed {
    let n: PlantSeed
    do {
      n = Generator.random('SEED') as PlantSeed
    } while (n.constructor === s.constructor)

    return n
  }

  private changeScroll(s: Scroll): Scroll {
    if (s instanceof ScrollOfUpgrade) {
      return new ScrollOfEnchantment()
    } else if (s instanceof ScrollOfEnchantment) {
      return new ScrollOfUpgrade()
    } else {
      let n: Scroll
      do {
        n = Generator.random('SCROLL') as Scroll
      } while (n.constructor === s.constructor)
      return n
    }
  }

  private changePotion(p: Potion): Potion {
    // Might extends strength, so it has to be asked about first. Upstream asks
    // about strength first, and so turns might into might.
    if (p instanceof PotionOfStrength) {
      return new PotionOfMight()
    } else if (p instanceof PotionOfMight) {
      return new PotionOfStrength()
    } else {
      let n: Potion
      do {
        n = Generator.random('POTION') as Potion
      } while (n.constructor === p.constructor)
      return n
    }
  }

  public override tileDesc(): string {
    return (
      'Power of change radiates from the water of this well. ' +
      'Throw an item into the well to turn it into something else.'
    )
  }
}

registerClass('com.watabou.pixeldungeon.actors.blobs.WaterOfTransmutation', WaterOfTransmutation)
bindLate('WaterOfTransmutation', WaterOfTransmutation)
