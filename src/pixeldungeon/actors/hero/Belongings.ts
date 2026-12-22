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

import type { Type } from '@/java/lang'
import { skipped } from '@/java/notPorted'
import { Random } from '@/watabou/utils/Random'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Wand } from '@/pixeldungeon/items/wands/Wand'
import type { Ring } from '@/pixeldungeon/items/rings/Ring'
import type { Item } from '@/pixeldungeon/items/Item'
import { Bag } from '@/pixeldungeon/items/bags/Bag'
import type { KindOfWeapon } from '@/pixeldungeon/items/KindOfWeapon'
import type { Armor } from '@/pixeldungeon/items/armor/Armor'
import type { Hero } from './Hero'
import type { Key } from '@/pixeldungeon/items/keys/Key'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { late, optionalLate } from '@/pixeldungeon/late'

/**
 * What the hero carries: the backpack, and what is worn or wielded.
 *
 * PARTIAL PORT — vertical slice. Ported: the backpack and iteration over
 * everything in it, and the keys. Not ported: wand charging, curse removal and the
 * random-unequipped pick, which need those item packages.
 *
 * Upstream types the two rings as `Ring`; that class is not ported yet, so they
 * hold `Item` until it lands.
 */
export class Belongings implements Iterable<Item> {
  public static readonly BACKPACK_SIZE = 19

  private owner: Hero

  public backpack: Bag

  public weapon: KindOfWeapon | null = null
  public armor: Armor | null = null
  public ring1: Ring | null = null
  public ring2: Ring | null = null

  constructor(owner: Hero) {
    this.owner = owner

    this.backpack = new Backpack()
    this.backpack.owner = owner
  }

  private static readonly WEAPON = 'weapon'
  private static readonly ARMOR = 'armor'
  private static readonly RING1 = 'ring1'
  private static readonly RING2 = 'ring2'

  public storeInBundle(bundle: Bundle): void {
    this.backpack.storeInBundle(bundle)

    bundle.put(Belongings.WEAPON, this.weapon)
    bundle.put(Belongings.ARMOR, this.armor)
    bundle.put(Belongings.RING1, this.ring1)
    bundle.put(Belongings.RING2, this.ring2)
  }

  public restoreFromBundle(bundle: Bundle): void {
    this.backpack.clear()
    this.backpack.restoreFromBundle(bundle)

    this.weapon = bundle.get(Belongings.WEAPON) as KindOfWeapon | null
    if (this.weapon !== null) {
      this.weapon.activate(this.owner)
    }

    this.armor = bundle.get(Belongings.ARMOR) as Armor | null

    // A ring's buff is an inner class, which no save can carry (see Ring);
    // activating the ring builds a fresh one.
    this.ring1 = bundle.get(Belongings.RING1) as Ring | null
    this.ring1?.activate(this.owner)

    this.ring2 = bundle.get(Belongings.RING2) as Ring | null
    this.ring2?.activate(this.owner)
  }

  /** Tops up every wand in the pack, or adds one charge each. Returns how many it touched. */
  public charge(full: boolean): number {
    let count = 0

    for (const item of this) {
      if (item instanceof Wand) {
        if (item.curCharges < item.maxCharges) {
          item.curCharges = full ? item.maxCharges : item.curCharges + 1
          count++

          item.updateQuickslot()
        }
      }
    }

    return count
  }

  /** Identifies everything worn, and reveals whether anything carried is cursed. */
  public observe(): void {
    if (this.weapon !== null) {
      this.weapon.identify()
      late.Badges.validateItemLevelAquired(this.weapon)
    }
    if (this.armor !== null) {
      this.armor.identify()
      late.Badges.validateItemLevelAquired(this.armor)
    }
    if (this.ring1 !== null) {
      this.ring1.identify()
      late.Badges.validateItemLevelAquired(this.ring1)
    }
    if (this.ring2 !== null) {
      this.ring2.identify()
      late.Badges.validateItemLevelAquired(this.ring2)
    }
    for (const item of this.backpack) {
      item.cursedKnown = true
    }
  }

  public uncurseEquipped(): void {
    late.ScrollOfRemoveCurse.uncurse(this.owner, this.armor, this.weapon, this.ring1, this.ring2)
  }

  /** The reverse, for a disarming trap or a thief. */
  public discharge(): number {
    let count = 0

    for (const item of this) {
      if (item instanceof Wand) {
        if (item.curCharges > 0) {
          item.curCharges--
          count++

          item.updateQuickslot()
        }
      }
    }

    return count
  }

  public getItem<T extends Item>(itemClass: Type<T>): T | null {
    for (const item of this) {
      if (item instanceof itemClass) {
        return item
      }
    }

    return null
  }

  /** The first key of exactly this kind made on `depth`; a subclass does not count. */
  public getKey<T extends Key>(kind: Type<T>, depth: number): T | null {
    for (const item of this.backpack) {
      if (item.constructor === kind && (item as Key).depth === depth) {
        return item as T
      }
    }

    return null
  }

  public countIronKeys(): void {
    // IronKey through `late`: a key is an Item, which Belongings sits downstream of.
    const IronKey = late.IronKey
    IronKey.curDepthQuantity = 0

    for (const item of this.backpack) {
      if (item instanceof IronKey && item.depth === Dungeon.depth) {
        IronKey.curDepthQuantity++
      }
    }
  }

  public randomUnequipped(): Item | null {
    return Random.elementOf(this.backpack.items)
  }

  /** The hero's own equipment, then everything in the backpack. */
  /**
   * What survives an ankh: whatever is worn, and anything unique.
   *
   * `depth` is the floor being returned to, and keys for it go too -- the
   * level is regenerated, so its old keys would open nothing. Passing -1 keeps
   * every key, which is what a non-boss floor does.
   */
  public resurrect(depth: number): void {
    const Key = optionalLate('Key')
    for (const item of [...this.backpack.items]) {
      if (Key !== null && item instanceof Key) {
        // `Key` is a value fetched at runtime, so instanceof does not narrow
        // `item` the way a static import would; the cast does it instead.
        if ((item as InstanceType<typeof Key>).depth === depth) {
          item.detachAll(this.backpack)
        }
      } else if (item.unique) {
        // Keep unique items
      } else if (!item.isEquipped(this.owner)) {
        item.detachAll(this.backpack)
      }
    }

    // What is worn comes back uncursed, and re-attaches its buffs.
    if (this.weapon !== null) {
      this.weapon.cursed = false
      this.weapon.activate(this.owner)
    }

    if (this.armor !== null) {
      this.armor.cursed = false
    }

    if (this.ring1 !== null) {
      this.ring1.cursed = false
      this.ring1.activate(this.owner)
    }
    if (this.ring2 !== null) {
      this.ring2.cursed = false
      this.ring2.activate(this.owner)
    }
  }

  /** Everything the hero carried becomes known -- what death reveals. */
  public identify(): void {
    for (const item of this) {
      item.identify()
    }
  }

  public *[Symbol.iterator](): IterableIterator<Item> {
    if (this.weapon !== null) {
      yield this.weapon
    }
    if (this.armor !== null) {
      yield this.armor
    }
    if (this.ring1 !== null) {
      yield this.ring1
    }
    if (this.ring2 !== null) {
      yield this.ring2
    }

    yield* this.backpack
  }
}

/** Upstream builds the backpack as an anonymous `Bag` subclass in the constructor. */
class Backpack extends Bag {
  constructor() {
    super()

    this.name = 'backpack'
    this.size = Belongings.BACKPACK_SIZE
  }
}
