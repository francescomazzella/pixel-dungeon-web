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
import { Sample } from '@/watabou/noosa/audio/Sample'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Assets } from '@/pixeldungeon/Assets'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { ShaftParticle } from '@/pixeldungeon/effects/particles/ShaftParticle'
import { Item } from '@/pixeldungeon/items/Item'
import { bindLate } from '@/pixeldungeon/late'
import { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { Glowing } from '@/pixeldungeon/sprites/ItemSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import type { Dewdrop } from './Dewdrop'
import { text } from '@/pixeldungeon/content/Strings'

/**
 * Holds up to ten dewdrops. Drinking them back heals, and a full vial empties
 * itself to save the hero from a killing blow.
 */
export class DewVial extends Item {
  private static readonly MAX_VOLUME = 10

  private static readonly AC_DRINK = 'DRINK'

  private static readonly TIME_TO_DRINK = 1

  private static get TXT_VALUE(): string {
    return text('items.DewVial.TXT_VALUE')
  }

  private static get TXT_STATUS(): string {
    return text('items.DewVial.TXT_STATUS')
  }

  private static get TXT_AUTO_DRINK(): string {
    return text('items.DewVial.TXT_AUTO_DRINK')
  }

  private static get TXT_COLLECTED(): string {
    return text('items.DewVial.TXT_COLLECTED')
  }

  private static get TXT_FULL(): string {
    return text('items.DewVial.TXT_FULL')
  }

  private static get TXT_EMPTY(): string {
    return text('items.DewVial.TXT_EMPTY')
  }

  private volume = 0

  constructor() {
    super()
    this.useDef('items.DewVial')

    this.defaultAction = DewVial.AC_DRINK
  }

  private static readonly VOLUME = 'volume'

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(DewVial.VOLUME, this.volume)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    this.volume = bundle.getInt(DewVial.VOLUME)
  }

  public override actions(hero: Hero): string[] {
    const actions = super.actions(hero)
    if (this.volume > 0) {
      actions.push(DewVial.AC_DRINK)
    }
    return actions
  }

  private static readonly NUM = 20
  private static readonly POW = Math.log10(DewVial.NUM)

  public override execute(hero: Hero, action: string = this.defaultAction): void {
    if (action === DewVial.AC_DRINK) {
      if (this.volume > 0) {
        const value = Math.ceil((Math.pow(this.volume, DewVial.POW) / DewVial.NUM) * hero.HT)
        const effect = Math.min(hero.HT - hero.HP, value)
        if (effect > 0) {
          hero.HP += effect
          hero.sprite?.emitter()?.burst(Speck.factory(Speck.HEALING), this.volume > 5 ? 2 : 1)
          hero.sprite?.showStatus(CharSprite.POSITIVE, DewVial.TXT_VALUE, effect)
        }

        this.volume = 0

        hero.spend(DewVial.TIME_TO_DRINK)
        hero.busy()

        Sample.INSTANCE.play(Assets.SND_DRINK)
        hero.sprite?.operate(hero.pos)

        this.updateQuickslot()
      } else {
        GLog.w(DewVial.TXT_EMPTY)
      }
    } else {
      super.execute(hero, action)
    }
  }

  public override isUpgradable(): boolean {
    return false
  }

  public override isIdentified(): boolean {
    return true
  }

  public isFull(): boolean {
    return this.volume >= DewVial.MAX_VOLUME
  }

  public collectDew(dew: Dewdrop): void {
    GLog.i(DewVial.TXT_COLLECTED)
    this.volume += dew.getQuantity()
    if (this.volume >= DewVial.MAX_VOLUME) {
      this.volume = DewVial.MAX_VOLUME
      GLog.p(DewVial.TXT_FULL)
    }

    this.updateQuickslot()
  }

  public fill(): void {
    this.volume = DewVial.MAX_VOLUME
    this.updateQuickslot()
  }

  /** The hero's last resort: a full vial empties itself rather than let them die. */
  public static autoDrink(hero: Hero): void {
    const vial = hero.belongings.getItem(DewVial)
    if (vial !== null && vial.isFull()) {
      vial.execute(hero)
      hero.sprite?.emitter()?.start(ShaftParticle.FACTORY, 0.2, 3)

      GLog.w(DewVial.TXT_AUTO_DRINK)
    }
  }

  private static readonly WHITE = new Glowing(0xffffcc)

  public override glowing(): Glowing | null {
    return this.isFull() ? DewVial.WHITE : null
  }

  public override status(): string | null {
    return Utils.format(DewVial.TXT_STATUS, this.volume, DewVial.MAX_VOLUME)
  }

  public override info(): string {
    return (
      'You can store excess dew in this tiny vessel for drinking it later. ' +
      'If the vial is full, in a moment of deadly peril the dew will be ' +
      'consumed automatically.'
    )
  }

  public override toString(): string {
    return super.toString() + ' (' + this.status() + ')'
  }
}

// Reached through `late` from the level graph; see late.ts.
bindLate('DewVial', DewVial)

registerClass('com.watabou.pixeldungeon.items.DewVial', DewVial)
