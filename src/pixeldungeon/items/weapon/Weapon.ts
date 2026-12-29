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

import { Badges } from '@/pixeldungeon/Badges'
import type { Bundlable, Bundle } from '@/watabou/utils/Bundle'
import { Random } from '@/watabou/utils/Random'
import type { Char } from '@/pixeldungeon/actors/Char'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { Item } from '@/pixeldungeon/items/Item'
import { KindOfWeapon } from '@/pixeldungeon/items/KindOfWeapon'
import { bindLate, late } from '@/pixeldungeon/late'
import { Glowing as GlowingImpl, type Glowing } from '@/pixeldungeon/sprites/ItemSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { registerType } from '@/java/registry'
import type { ItemDef } from '@/pixeldungeon/content/types'
import { text } from '@/pixeldungeon/content/Strings'

/** Upstream `Weapon.Imbue`. */
export type Imbue = 'NONE' | 'SPEED' | 'ACCURACY'

/** Upstream `Weapon.Enchantment`, the base of the eleven enchantments. */
export abstract class Enchantment implements Bundlable {
  public abstract proc(weapon: Weapon, attacker: Char, defender: Char, damage: number): boolean

  public name(weaponName: string): string {
    return weaponName
  }

  public glowing(): Glowing | null {
    return GlowingImpl.WHITE
  }

  public storeInBundle(_bundle: Bundle): void {}

  public restoreFromBundle(_bundle: Bundle): void {}

  /**
   * One of the eleven, weighted. The kind list comes through `late`: those
   * classes extend this one, so importing them here would be a cycle.
   */
  public static random(): Enchantment {
    const kinds = late.EnchantmentKinds
    const classes = kinds.all()
    return new classes[Random.chances(kinds.chances())]()
  }
}

/**
 * A wielded weapon: its strength requirement, accuracy and delay, how
 * familiarity identifies it, and its enchantment.
 */
/*
 * `TXT_TO_STRING()` and `TXT_BROKEN()` are class constants upstream, but Item
 * declares its own private statics of those names and TypeScript will not let a
 * subclass redeclare them. They live at module scope instead, which keeps
 * upstream's text and its visibility.
 */
const TXT_TO_STRING = (): string => text('items.weapon.Weapon.TXT_TO_STRING')
const TXT_BROKEN = (): string => text('items.weapon.Weapon.TXT_BROKEN')

export abstract class Weapon extends KindOfWeapon {
  private static readonly HITS_TO_KNOW = 20

  private static get TXT_IDENTIFY(): string {
    return text('items.weapon.Weapon.TXT_IDENTIFY')
  }

  private static get TXT_INCOMPATIBLE(): string {
    return text('items.weapon.Weapon.TXT_INCOMPATIBLE')
  }

  public STR = 10
  public ACU = 1
  public DLY = 1

  protected override applyDef(def: ItemDef): void {
    super.applyDef(def)
    if (def.strength !== undefined) this.STR = def.strength
  }

  public imbue: Imbue = 'NONE'

  private hitsToKnow = Weapon.HITS_TO_KNOW

  protected enchantment: Enchantment | null = null

  public override proc(attacker: Char, defender: Char, damage: number): void {
    this.enchantment?.proc(this, attacker, defender, damage)

    if (!this.levelKnown) {
      if (--this.hitsToKnow <= 0) {
        this.levelKnown = true
        GLog.i(Weapon.TXT_IDENTIFY, this.getName(), this.toString())
        Badges.validateItemLevelAquired(this)
      }
    }

    this.use()
  }

  private static readonly UNFAMILIRIARITY = 'unfamiliarity'
  private static readonly ENCHANTMENT = 'enchantment'
  private static readonly IMBUE = 'imbue'

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(Weapon.UNFAMILIRIARITY, this.hitsToKnow)
    bundle.put(Weapon.ENCHANTMENT, this.enchantment)
    bundle.put(Weapon.IMBUE, this.imbue)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    if ((this.hitsToKnow = bundle.getInt(Weapon.UNFAMILIRIARITY)) === 0) {
      this.hitsToKnow = Weapon.HITS_TO_KNOW
    }
    this.enchantment = bundle.get(Weapon.ENCHANTMENT) as Enchantment | null
    this.imbue = (bundle.getString(Weapon.IMBUE) || 'NONE') as Imbue
  }

  public override acuracyFactor(hero: Hero): number {
    let encumbrance = this.STR - hero.getSTR()

    // A warrior throws badly, a huntress well.
    if (this instanceof late.MissileWeapon) {
      switch (hero.heroClass) {
        case 'WARRIOR':
          encumbrance += 3
          break
        case 'HUNTRESS':
          encumbrance -= 2
          break
        default:
      }
    }

    return (
      (encumbrance > 0 ? this.ACU / Math.pow(1.5, encumbrance) : this.ACU) *
      (this.imbue === 'ACCURACY' ? 1.5 : 1.0)
    )
  }

  public override speedFactor(hero: Hero): number {
    let encumrance = this.STR - hero.getSTR()
    if (this instanceof late.MissileWeapon && hero.heroClass === 'HUNTRESS') {
      encumrance -= 2
    }

    return (
      (encumrance > 0 ? this.DLY * Math.pow(1.2, encumrance) : this.DLY) *
      (this.imbue === 'SPEED' ? 0.6 : 1.0)
    )
  }

  public override damageRoll(hero: Hero): number {
    let damage = super.damageRoll(hero)

    // Excess strength adds damage in melee -- or, for a huntress, only when
    // she throws.
    if ((hero.rangedWeapon !== null) === (hero.heroClass === 'HUNTRESS')) {
      const exStr = hero.getSTR() - this.STR
      if (exStr > 0) {
        damage += Random.IntRange(0, exStr)
      }
    }

    return damage
  }

  /** Upstream `upgrade( boolean enchant )`; the no-arg form is on Item. */
  public upgradeEnchanting(enchant: boolean): Item {
    if (this.enchantment !== null) {
      if (!enchant && Random.Int(this.getLevel()) > 0) {
        GLog.w(Weapon.TXT_INCOMPATIBLE)
        this.enchant(null)
      }
    } else {
      if (enchant) {
        this.enchant()
      }
    }

    return super.upgrade()
  }

  public override maxDurability(lvl: number = this.getLevel()): number {
    return 5 * (lvl < 16 ? 16 - lvl : 1)
  }

  public override toString(): string {
    return this.levelKnown
      ? Utils.format(this.isBroken() ? TXT_BROKEN() : TXT_TO_STRING(), super.toString(), this.STR)
      : super.toString()
  }

  public override getName(): string {
    return this.enchantment === null ? super.getName() : this.enchantment.name(super.getName())
  }

  public override random(): Item {
    if (Random.Float() < 0.4) {
      let n = 1
      if (Random.Int(3) === 0) {
        n++
        if (Random.Int(3) === 0) {
          n++
        }
      }
      if (Random.Int(2) === 0) {
        this.upgradeBy(n)
      } else {
        this.degradeBy(n)
        this.cursed = true
      }
    }
    return this
  }

  /** Upstream `enchant( Enchantment )`; the no-arg form rolls a new, different one. */
  public enchant(ench?: Enchantment | null): Weapon {
    if (ench === undefined) {
      const oldEnchantment = this.enchantment?.constructor ?? null
      ench = Enchantment.random()
      while (ench.constructor === oldEnchantment) {
        ench = Enchantment.random()
      }
    }

    this.enchantment = ench
    return this
  }

  public isEnchanted(): boolean {
    return this.enchantment !== null
  }

  public override glowing(): Glowing | null {
    return this.enchantment?.glowing() ?? null
  }
}

// ItemSlot checks for Weapon through `late`; see late.ts.
bindLate('Weapon', Weapon)

// Named in content data (a loot category's parent).
registerType('com.watabou.pixeldungeon.items.weapon.Weapon', Weapon)
