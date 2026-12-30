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
import { idiv } from '@/java/lang'
import { registerInnerClass, registerType } from '@/java/registry'
import { skipped } from '@/java/notPorted'
import { Sample } from '@/watabou/noosa/audio/Sample'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Random } from '@/watabou/utils/Random'
import type { Callback } from '@/watabou/utils/misc'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Invisibility } from '@/pixeldungeon/actors/buffs/Invisibility'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { MagicMissile } from '@/pixeldungeon/effects/MagicMissile'
import { Item } from '@/pixeldungeon/items/Item'
import { ItemStatusHandler } from '@/pixeldungeon/items/ItemStatusHandler'
import { KindOfWeapon } from '@/pixeldungeon/items/KindOfWeapon'
import type { Bag } from '@/pixeldungeon/items/bags/Bag'
import { bindLate, late } from '@/pixeldungeon/late'
import { Power } from '@/pixeldungeon/items/rings/RingOfPower'
import { Ballistica } from '@/pixeldungeon/mechanics/Ballistica'
import type { CellSelectorListener } from '@/pixeldungeon/scenes/CellSelector'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { QuickSlot } from '@/pixeldungeon/ui/QuickSlot'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { text } from '@/pixeldungeon/content/Strings'

/**
 * A wand, known by the wood it is cut from until it is used often enough.
 *
 * Charges come back on their own, through a `Charger` buff attached to whoever
 * carries it; a mage's recharge faster. Zapping asks for a target cell, traces
 * a `Ballistica` to it, and lets `onZap` do the rest.
 *
 * Upstream keeps the list of kinds as a static array of its own subclasses;
 * here it lives in `WandKinds`, reached through `late`, for the same reason
 * Scroll's and Potion's do (PORTING.md, "A base class must not import its
 * subclass").
 */
export abstract class Wand extends KindOfWeapon {
  private static readonly USAGES_TO_KNOW = 40

  public static readonly AC_ZAP = 'ZAP'

  private static get TXT_WOOD(): string {
    return text('items.wands.Wand.TXT_WOOD')
  }

  private static get TXT_DAMAGE(): string {
    return text('items.wands.Wand.TXT_DAMAGE')
  }

  private static get TXT_WEAPON(): string {
    return text('items.wands.Wand.TXT_WEAPON')
  }

  private static get TXT_FIZZLES(): string {
    return text('items.wands.Wand.TXT_FIZZLES')
  }

  private static get TXT_SELF_TARGET(): string {
    return text('items.wands.Wand.TXT_SELF_TARGET')
  }

  private static get TXT_IDENTIFY(): string {
    return text('items.wands.Wand.TXT_IDENTIFY')
  }

  private static readonly TIME_TO_ZAP = 1

  public maxCharges = this.initialCharges()
  public curCharges = this.maxCharges

  protected charger: Charger | null = null

  private curChargeKnown = false

  private usagesToKnow = Wand.USAGES_TO_KNOW

  protected hitChars = true

  private static readonly woods = [
    'holly',
    'yew',
    'ebony',
    'cherry',
    'teak',
    'rowan',
    'willow',
    'mahogany',
    'bamboo',
    'purpleheart',
    'oak',
    'birch',
  ]
  private static readonly images = [
    ItemSpriteSheet.WAND_HOLLY,
    ItemSpriteSheet.WAND_YEW,
    ItemSpriteSheet.WAND_EBONY,
    ItemSpriteSheet.WAND_CHERRY,
    ItemSpriteSheet.WAND_TEAK,
    ItemSpriteSheet.WAND_ROWAN,
    ItemSpriteSheet.WAND_WILLOW,
    ItemSpriteSheet.WAND_MAHOGANY,
    ItemSpriteSheet.WAND_BAMBOO,
    ItemSpriteSheet.WAND_PURPLEHEART,
    ItemSpriteSheet.WAND_OAK,
    ItemSpriteSheet.WAND_BIRCH,
  ]

  private static handler: ItemStatusHandler<Wand> | null = null

  private wood = ''

  public static initWoods(): void {
    Wand.handler = new ItemStatusHandler<Wand>(late.WandKinds.all(), Wand.woods, Wand.images)
  }

  public static save(bundle: Bundle): void {
    Wand.statusHandler().save(bundle)
  }

  public static restore(bundle: Bundle): void {
    Wand.handler = new ItemStatusHandler<Wand>(late.WandKinds.all(), Wand.woods, Wand.images, bundle)
  }

  /** Upstream calls initWoods() from Dungeon.init; this also serves as a fallback. */
  private static statusHandler(): ItemStatusHandler<Wand> {
    if (Wand.handler === null) {
      Wand.initWoods()
    }
    return Wand.handler as ItemStatusHandler<Wand>
  }

  constructor() {
    super()

    this.defaultAction = Wand.AC_ZAP

    // Upstream swallows the lookup failure here: the wand of magic missile is
    // not one of the kinds that get a wood, so it keeps its own name and image.
    const handler = Wand.statusHandler()
    const image = handler.image(this)
    if (image !== 0) {
      this.image = image
    }
    this.wood = handler.label(this)
  }

  public override actions(hero: Hero): string[] {
    const actions = super.actions(hero)
    if (this.curCharges > 0 || !this.curChargeKnown) {
      actions.push(Wand.AC_ZAP)
    }
    if (!late.HeroClasses.has(hero, 'wands')) {
      for (const a of [Wand.AC_EQUIP, Wand.AC_UNEQUIP]) {
        const i = actions.indexOf(a)
        if (i >= 0) {
          actions.splice(i, 1)
        }
      }
    }
    return actions
  }

  public override doUnequip(hero: Hero, collect: boolean, single = true): boolean {
    this.onDetach()
    return super.doUnequip(hero, collect, single)
  }

  public override activate(hero: Hero): void {
    this.charge(hero)
  }

  public override execute(hero: Hero, action: string = this.defaultAction): void {
    if (action === Wand.AC_ZAP) {
      Item.curUser = hero
      Item.curItem = this
      GameScene.selectCell(Wand.zapper)
    } else {
      super.execute(hero, action)
    }
  }

  protected abstract onZap(cell: number): void

  public override collect(container: Bag | null = null): boolean {
    if (super.collect(container)) {
      if (container !== null && container.owner !== null) {
        this.charge(container.owner)
      }
      return true
    } else {
      return false
    }
  }

  public charge(owner: Char): void {
    if (this.charger === null) {
      this.charger = new Charger(this)
      this.charger.attachTo(owner)
    }
  }

  public override onDetach(): void {
    this.stopCharging()
  }

  public stopCharging(): void {
    if (this.charger !== null) {
      this.charger.detach()
      this.charger = null
    }
  }

  public power(): number {
    const eLevel = this.effectiveLevel()
    if (this.charger !== null) {
      const power = this.charger.target.buff(Power)
      return power === null ? eLevel : Math.max(eLevel + power.level, 0)
    } else {
      return eLevel
    }
  }

  protected isKnown(): boolean {
    return Wand.statusHandler().isKnown(this)
  }

  public setKnown(): void {
    if (!this.isKnown()) {
      Wand.statusHandler().know(this)
    }

    Badges.validateAllWandsIdentified()
  }

  public override identify(): Item {
    this.setKnown()
    this.curChargeKnown = true
    super.identify()

    this.updateQuickslot()

    return this
  }

  public override toString(): string {
    let s = super.toString()

    const status = this.status()
    if (status !== null) {
      s += ' (' + status + ')'
    }

    if (this.isBroken()) {
      s = 'broken ' + s
    }

    return s
  }

  public override getName(): string {
    return this.isKnown() ? this.name : this.wood + ' wand'
  }

  public override info(): string {
    let info = this.isKnown() ? this.desc() : Wand.TXT_WOOD.replace('%s', this.wood)
    if (Dungeon.hero !== null && late.HeroClasses.has(Dungeon.hero, 'wands')) {
      info += text('items.wands.Wand.info.part1')
      if (this.levelKnown) {
        const min = this.min()
        info += Wand.TXT_DAMAGE.replace('%d', String(min + idiv(this.max() - min, 2)))
      } else {
        info += Wand.TXT_WEAPON
      }
    }
    return info
  }

  public override isIdentified(): boolean {
    return super.isIdentified() && this.isKnown() && this.curChargeKnown
  }

  public override status(): string | null {
    if (this.levelKnown) {
      return (this.curChargeKnown ? String(this.curCharges) : '?') + '/' + this.maxCharges
    } else {
      return null
    }
  }

  public override upgrade(): Item {
    super.upgrade()

    this.updateLevel()
    this.curCharges = Math.min(this.curCharges + 1, this.maxCharges)
    this.updateQuickslot()

    return this
  }

  public override degrade(): Item {
    super.degrade()

    this.updateLevel()
    this.updateQuickslot()

    return this
  }

  public override maxDurability(lvl: number = this.getLevel()): number {
    return 6 * (lvl < 16 ? 16 - lvl : 1)
  }

  protected updateLevel(): void {
    this.maxCharges = Math.min(this.initialCharges() + this.getLevel(), 9)
    this.curCharges = Math.min(this.curCharges, this.maxCharges)
  }

  protected initialCharges(): number {
    return 2
  }

  public override min(): number {
    const tier = 1 + idiv(this.effectiveLevel(), 3)
    return tier
  }

  public override max(): number {
    const level = this.effectiveLevel()
    const tier = 1 + idiv(level, 3)
    return idiv(tier * tier - tier + 10, 2) + level
  }

  protected fx(cell: number, callback: Callback): void {
    const user = Item.curUser as Hero
    MagicMissile.blueLight(user.sprite!.parent!, user.pos, cell, callback)
    Sample.INSTANCE.play(Assets.SND_ZAP)
  }

  protected wandUsed(): void {
    this.curCharges--
    if (!this.isIdentified() && --this.usagesToKnow <= 0) {
      this.identify()
      GLog.w(Wand.TXT_IDENTIFY, this.getName())
    } else {
      this.updateQuickslot()
    }

    this.use()
    ;(Item.curUser as Hero).spendAndNext(Wand.TIME_TO_ZAP)
  }

  public override random(): Item {
    if (Random.Float() < 0.5) {
      this.upgrade()
      if (Random.Float() < 0.15) {
        this.upgrade()
      }
    }

    return this
  }

  public static allKnown(): boolean {
    return Wand.statusHandler().known().size === late.WandKinds.all().length
  }

  public override price(): number {
    const own = this.defPrice()
    if (own !== null) {
      return own
    }
    return this.considerState(50)
  }

  private static readonly UNFAMILIRIARITY = 'unfamiliarity'
  private static readonly MAX_CHARGES = 'maxCharges'
  private static readonly CUR_CHARGES = 'curCharges'
  private static readonly CUR_CHARGE_KNOWN = 'curChargeKnown'

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(Wand.UNFAMILIRIARITY, this.usagesToKnow)
    bundle.put(Wand.MAX_CHARGES, this.maxCharges)
    bundle.put(Wand.CUR_CHARGES, this.curCharges)
    bundle.put(Wand.CUR_CHARGE_KNOWN, this.curChargeKnown)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    if ((this.usagesToKnow = bundle.getInt(Wand.UNFAMILIRIARITY)) === 0) {
      this.usagesToKnow = Wand.USAGES_TO_KNOW
    }
    this.maxCharges = bundle.getInt(Wand.MAX_CHARGES)
    this.curCharges = bundle.getInt(Wand.CUR_CHARGES)
    this.curChargeKnown = bundle.getBoolean(Wand.CUR_CHARGE_KNOWN)
  }

  protected static zapper: CellSelectorListener = {
    onSelect(target: number | null): void {
      if (target === null) {
        return
      }

      const user = Item.curUser as Hero

      if (target === user.pos) {
        GLog.i(Wand.TXT_SELF_TARGET)
        return
      }

      const curWand = Item.curItem as Wand

      curWand.setKnown()

      const cell = Ballistica.cast(user.pos, target, true, curWand.hitChars)
      user.sprite?.zap(cell)

      QuickSlot.target(curWand, Actor.findChar(cell))

      if (curWand.curCharges > 0) {
        user.busy()

        curWand.fx(cell, {
          call(): void {
            curWand.onZap(cell)
            curWand.wandUsed()
          },
        })

        Invisibility.dispel()
      } else {
        user.spendAndNext(Wand.TIME_TO_ZAP)
        GLog.w(Wand.TXT_FIZZLES)
        curWand.levelKnown = true

        curWand.updateQuickslot()
      }
    },

    prompt(): string | null {
      return 'Choose direction to zap'
    },
  }
}

/**
 * Upstream `Wand.Charger`, a non-static inner class.
 *
 * It is registered for writing only (registerInnerClass): Java cannot reflectively
 * instantiate a non-static inner class either, so upstream's loader drops the
 * Charger from a save and the wand picks a new one up when it is equipped
 * again (Belongings.restoreFromBundle calls activate on the weapon). An
 * unregistered name takes the same path here -- Bundle.instantiate returns
 * null and Char skips it.
 */
export class Charger extends Buff {
  private static readonly TIME_TO_CHARGE = 40

  constructor(private readonly wand: Wand) {
    super()
  }

  public override attachTo(target: Char): boolean {
    super.attachTo(target)
    this.delay()

    return true
  }

  public override act(): boolean {
    if (this.wand.curCharges < this.wand.maxCharges) {
      this.wand.curCharges++
      this.wand.updateQuickslot()
    }

    this.delay()

    return true
  }

  protected delay(): void {
    const time2charge = late.HeroClasses.has(this.target as Hero, 'wands')
      ? Charger.TIME_TO_CHARGE / Math.sqrt(1 + this.wand.effectiveLevel())
      : Charger.TIME_TO_CHARGE
    this.spend(time2charge)
  }
}

// Wand itself is abstract and never appears in a save: only its kinds register.
// Dungeon reaches its save/restore through `late`; see late.ts.
bindLate('Wand', Wand)

// Written into saves but never restored -- an inner class upstream; see registry.
registerInnerClass('com.watabou.pixeldungeon.items.wands.Wand$Charger', Charger)

// Named in content data (a loot category's parent).
registerType('com.watabou.pixeldungeon.items.wands.Wand', Wand)
