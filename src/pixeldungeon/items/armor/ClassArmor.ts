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

import { Content } from '@/pixeldungeon/content/Content'
import type { Bundle } from '@/watabou/utils/Bundle'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { bindLate, late } from '@/pixeldungeon/late'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Armor } from './Armor'
import { text } from '@/pixeldungeon/content/Strings'

const TXT_LOW_HEALTH = (): string => text('items.armor.ClassArmor.TXT_LOW_HEALTH')
const TXT_NOT_EQUIPPED = (): string => text('items.armor.ClassArmor.TXT_NOT_EQUIPPED')

const ARMOR_STR = 'STR'
const ARMOR_DR = 'DR'

/**
 * A class's epic armour, made with an armour kit. It keeps the strength,
 * protection and glyph of the armour it was made from, and adds a special
 * power that costs a third of the wearer's health. Only its own class may
 * wear it.
 */
export abstract class ClassArmor extends Armor {
  /** Upstream's private `DR` field; renamed, as `DR()` is the method. */
  private drValue = 0

  constructor() {
    super(6)

    this.levelKnown = true
    this.cursedKnown = true
    this.defaultAction = this.special()
  }

  /**
   * Whether this is `hero`'s class's armour, which only that class may wear.
   * Web addition (PORTING.md, "Content as data"): upstream checks each
   * class by name.
   */
  protected belongsTo(hero: Hero): boolean {
    return late.HeroClasses.def(hero.heroClass).classArmor === Content.idOf(this)
  }

  /** Turns an armour into the owner's class armour, keeping what made it good. */
  public static upgrade(owner: Hero, armor: Armor): ClassArmor {
    // The class's armour, by name (content/heroes.ts): the four upstream
    // ones extend this class, so they are not imported here.
    const classArmor = new (Content.classOf<new () => ClassArmor>(
      late.HeroClasses.def(owner.heroClass).classArmor,
    ))()

    classArmor.STR = armor.STR
    classArmor.drValue = armor.DR()

    classArmor.inscribe(armor.glyph)

    return classArmor
  }

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(ARMOR_STR, this.STR)
    bundle.put(ARMOR_DR, this.drValue)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.STR = bundle.getInt(ARMOR_STR)
    this.drValue = bundle.getInt(ARMOR_DR)
  }

  public override actions(hero: Hero): string[] {
    const actions = super.actions(hero)
    if (hero.HP >= 3 && this.isEquipped(hero)) {
      actions.push(this.special())
    }
    return actions
  }

  public override execute(hero: Hero, action: string): void {
    if (action !== this.special()) {
      super.execute(hero, action)
      return
    }

    if (hero.HP < 3) {
      GLog.w(TXT_LOW_HEALTH())
    } else if (!this.isEquipped(hero)) {
      GLog.w(TXT_NOT_EQUIPPED())
    } else {
      ClassArmor.curUser = hero
      this.doSpecial()
    }
  }

  public abstract special(): string

  public abstract doSpecial(): void

  public override DR(): number {
    return this.drValue
  }

  public override isUpgradable(): boolean {
    return false
  }

  public override isIdentified(): boolean {
    return true
  }

  public override price(): number {
    return 0
  }

  public override desc(): string {
    if (this.def?.desc !== undefined) {
      return this.def.desc
    }
    return text('items.armor.ClassArmor.desc')
  }
}

bindLate('ClassArmor', ClassArmor)
