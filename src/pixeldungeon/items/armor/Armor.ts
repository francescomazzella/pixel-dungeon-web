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

import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Badges } from '@/pixeldungeon/Badges'
import { toInt } from '@/java/lang'
import type { Bundle } from '@/watabou/utils/Bundle'
import type { Char } from '@/pixeldungeon/actors/Char'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { EquipableItem } from '@/pixeldungeon/items/EquipableItem'
import { bindLate, late } from '@/pixeldungeon/late'
import type { Bundlable } from '@/watabou/utils/Bundle'
import { Random } from '@/watabou/utils/Random'
import { Glowing as GlowingImpl, type Glowing } from '@/pixeldungeon/sprites/ItemSprite'
import type { Item } from '@/pixeldungeon/items/Item'
import type { HeroSprite } from '@/pixeldungeon/sprites/HeroSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { registerType } from '@/java/registry'
import type { ItemDef } from '@/pixeldungeon/content/types'
import { text } from '@/pixeldungeon/content/Strings'

/**
 * Worn armour: its damage reduction, its strength requirement, and the glyph on
 * it.
 *
 */
/*
 * `TXT_TO_STRING()` and `TXT_BROKEN()` are class constants upstream, but Item
 * declares its own private statics of those names and TypeScript will not let a
 * subclass redeclare them. They live at module scope instead, which keeps
 * upstream's text and its visibility.
 */
const TXT_TO_STRING = (): string => text('items.armor.Armor.TXT_TO_STRING')
const TXT_BROKEN = (): string => text('items.armor.Armor.TXT_BROKEN')

/**
 * Upstream `Armor.Glyph`, the base of the eleven glyphs.
 *
 * Unlike an enchantment's `proc`, a glyph's returns the damage -- it can
 * change or cancel it, which is how viscosity defers a blow entirely.
 */
export abstract class Glyph implements Bundlable {
  public abstract proc(armor: Armor, attacker: Char, defender: Char, damage: number): number

  public name(armorName: string): string {
    return armorName
  }

  public glowing(): Glowing | null {
    return GlowingImpl.WHITE
  }

  public storeInBundle(_bundle: Bundle): void {}

  public restoreFromBundle(_bundle: Bundle): void {}

  /**
   * Records this glyph as the killer when its own wearer dies by it, so the
   * death screen can name what did it.
   */
  public checkOwner(owner: Char): boolean {
    if (!owner.isAlive() && owner instanceof late.Hero) {
      ;(owner as InstanceType<typeof late.Hero>).killerGlyph = this
      Badges.validateDeathFromGlyph()
      return true
    }
    return false
  }

  /**
   * One of the eleven, all equally likely. The kind list comes through
   * `late`: those classes extend this one, so importing them here is a cycle.
   */
  public static random(): Glyph {
    const kinds = late.GlyphKinds
    const classes = kinds.all()
    return new classes[Random.chances(kinds.chances())]()
  }
}

export class Armor extends EquipableItem {
  private static readonly HITS_TO_KNOW = 10

  private static get TXT_EQUIP_CURSED(): string {
    return text('items.armor.Armor.TXT_EQUIP_CURSED')
  }

  private static get TXT_IDENTIFY(): string {
    return text('items.armor.Armor.TXT_IDENTIFY')
  }

  public tier: number
  public STR: number

  private hitsToKnow = Armor.HITS_TO_KNOW

  public glyph: Glyph | null = null

  constructor(tier = 1) {
    super()

    this.tier = tier
    this.STR = this.typicalSTR()
  }

  protected override applyDef(def: ItemDef): void {
    super.applyDef(def)
    if (def.tier !== undefined) this.tier = def.tier
    this.STR = def.strength ?? this.typicalSTR()
  }

  private static readonly UNFAMILIRIARITY = 'unfamiliarity'
  private static readonly GLYPH = 'glyph'

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(Armor.UNFAMILIRIARITY, this.hitsToKnow)
    bundle.put(Armor.GLYPH, this.glyph)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    if ((this.hitsToKnow = bundle.getInt(Armor.UNFAMILIRIARITY)) === 0) {
      this.hitsToKnow = Armor.HITS_TO_KNOW
    }
    this.glyph = bundle.get(Armor.GLYPH) as Glyph | null
  }

  public override actions(hero: Hero): string[] {
    const actions = super.actions(hero)
    actions.push(this.isEquipped(hero) ? Armor.AC_UNEQUIP : Armor.AC_EQUIP)
    return actions
  }

  public override doEquip(hero: Hero): boolean {
    this.detach(hero.belongings.backpack)

    const current = hero.belongings.armor as Armor | null
    if (current === null || current.doUnequip(hero, true, false)) {
      hero.belongings.armor = this

      this.cursedKnown = true
      if (this.cursed) {
        Armor.equipCursed(hero)
        GLog.n(Armor.TXT_EQUIP_CURSED, this.toString())
      }

      ;(hero.sprite as HeroSprite | null)?.updateArmor()

      hero.spendAndNext(this.time2equip(hero))
      return true
    } else {
      this.collect(hero.belongings.backpack)
      return false
    }
  }

  public override doUnequip(hero: Hero, collect: boolean, single = true): boolean {
    if (super.doUnequip(hero, collect, single)) {
      hero.belongings.armor = null
      ;(hero.sprite as HeroSprite | null)?.updateArmor()

      return true
    } else {
      return false
    }
  }

  public override isEquipped(hero: Hero): boolean {
    return hero.belongings.armor === this
  }

  public DR(): number {
    return this.tier * (2 + this.effectiveLevel() + (this.glyph === null ? 0 : 1))
  }

  public override upgrade(): Item {
    this.STR--
    return super.upgrade()
  }

  public override degrade(): Item {
    this.STR++
    return super.degrade()
  }

  public override maxDurability(lvl: number = this.getLevel()): number {
    return 6 * (lvl < 16 ? 16 - lvl : 1)
  }

  public proc(attacker: Char, defender: Char, damage: number): number {
    if (this.glyph !== null) {
      damage = this.glyph.proc(this, attacker, defender, damage)
    }

    if (!this.levelKnown) {
      if (--this.hitsToKnow <= 0) {
        this.levelKnown = true
        GLog.w(Armor.TXT_IDENTIFY, this.getName(), this.toString())
        Badges.validateItemLevelAquired(this)
      }
    }

    this.use()

    return damage
  }

  public typicalSTR(): number {
    return 7 + this.tier * 2
  }

  public override toString(): string {
    return this.levelKnown
      ? Utils.format(this.isBroken() ? TXT_BROKEN() : TXT_TO_STRING(), super.toString(), this.STR)
      : super.toString()
  }

  /** The armour described in full: its protection, its weight, its glyph and its curse. */
  public override info(): string {
    const hero = Dungeon.hero as Hero
    const name = this.getName()
    let info = this.desc()

    if (this.levelKnown) {
      info += `\n\nThis ${name} provides damage absorption up to ${Math.max(this.DR(), 0)} points per attack. `

      if (this.STR > hero.getSTR()) {
        info += this.isEquipped(hero)
          ? '\n\nBecause of your inadequate strength your movement speed and defense skill is decreased. '
          : '\n\nBecause of your inadequate strength wearing this armor ' +
            'will decrease your movement speed and defense skill. '
      }
    } else {
      // Upstream's text has a doubled space before "and"; kept.
      info +=
        `\n\nTypical ${name} provides damage absorption up to ${this.typicalDR()} points per attack ` +
        ` and requires ${this.typicalSTR()} points of strength. `
      if (this.typicalSTR() > hero.getSTR()) {
        info += text('items.armor.Armor.info.part1')
      }
    }

    if (this.glyph !== null) {
      info += text('items.armor.Armor.info.part2')
    }

    if (this.isEquipped(hero)) {
      info +=
        `\n\nYou are wearing the ${name}` +
        (this.cursed ? ', and because it is cursed, you are powerless to remove it.' : '.')
    } else if (this.cursedKnown && this.cursed) {
      info += `\n\nYou can feel a malevolent magic lurking within the ${name}.`
    }

    return info
  }

  public typicalDR(): number {
    return this.tier * 2
  }

  public override price(): number {
    const own = this.defPrice()
    if (own !== null) {
      return own
    }
    return this.considerState(20 * (1 << (this.tier - 1)))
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

    if (Random.Int(10) === 0) {
      this.inscribe()
    }

    return this
  }

  /** Upstream's `inscribe( Glyph )`; the no-arg form rolls a different one. */
  /**
   * Upstream overloads this: `inscribe( Glyph )` sets the glyph -- null
   * clearing it -- and `inscribe()` rolls a new one, different from the last.
   */
  public inscribe(glyph?: Glyph | null): Armor {
    if (glyph !== undefined) {
      this.glyph = glyph
      return this
    }

    const old = this.glyph === null ? null : this.glyph.constructor
    let gl = Glyph.random()
    while (gl.constructor === old) {
      gl = Glyph.random()
    }

    return this.inscribe(gl)
  }

  public override getName(): string {
    return this.glyph === null ? super.getName() : this.glyph.name(super.getName())
  }

  public override glowing(): Glowing | null {
    return this.glyph === null ? null : this.glyph.glowing()
  }
}

// ItemSlot checks for Armor through `late`; see late.ts.
bindLate('Armor', Armor)

// Named in content data (a loot category's parent).
registerType('com.watabou.pixeldungeon.items.armor.Armor', Armor)
