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
import { INT_MAX } from '@/java/lang'
import { skipped } from '@/java/notPorted'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { EquipableItem } from '@/pixeldungeon/items/EquipableItem'
import type { Item } from '@/pixeldungeon/items/Item'
import { ItemStatusHandler } from '@/pixeldungeon/items/ItemStatusHandler'
import { bindLate, late } from '@/pixeldungeon/late'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { WndOptions } from '@/pixeldungeon/windows/WndOptions'
import { registerType } from '@/java/registry'
import { text } from '@/pixeldungeon/content/Strings'

/**
 * A ring, known by its gem until it has been worn long enough.
 *
 * A worn ring attaches a `RingBuff` to its wearer, and that buff is the whole
 * mechanism: nothing here reads the ring, the code that cares looks for the
 * buff. Hero.attackSkill looks for Accuracy, Regeneration for Rejuvenation,
 * Wand.power for Power, and so on. The buff carries the ring's level, so a
 * degraded ring works against its wearer by the same route.
 *
 * Upstream keeps the list of kinds as a static array of its own subclasses;
 * here it lives in `RingKinds`, reached through `late`, for the same reason
 * Scroll's, Potion's and Wand's do (PORTING.md, "A base class must not import
 * its subclass").
 */
export class Ring extends EquipableItem {
  private static readonly TICKS_TO_KNOW = 200

  private static readonly TIME_TO_EQUIP = 1

  private static get TXT_IDENTIFY(): string {
    return text('items.rings.Ring.TXT_IDENTIFY')
  }

  private static get TXT_UNEQUIP_TITLE(): string {
    return text('items.rings.Ring.TXT_UNEQUIP_TITLE')
  }

  private static get TXT_UNEQUIP_MESSAGE(): string {
    return text('items.rings.Ring.TXT_UNEQUIP_MESSAGE')
  }

  protected buffInstance: RingBuff | null = null

  private static readonly gems = [
    'diamond',
    'opal',
    'garnet',
    'ruby',
    'amethyst',
    'topaz',
    'onyx',
    'tourmaline',
    'emerald',
    'sapphire',
    'quartz',
    'agate',
  ]
  private static readonly images = [
    ItemSpriteSheet.RING_DIAMOND,
    ItemSpriteSheet.RING_OPAL,
    ItemSpriteSheet.RING_GARNET,
    ItemSpriteSheet.RING_RUBY,
    ItemSpriteSheet.RING_AMETHYST,
    ItemSpriteSheet.RING_TOPAZ,
    ItemSpriteSheet.RING_ONYX,
    ItemSpriteSheet.RING_TOURMALINE,
    ItemSpriteSheet.RING_EMERALD,
    ItemSpriteSheet.RING_SAPPHIRE,
    ItemSpriteSheet.RING_QUARTZ,
    ItemSpriteSheet.RING_AGATE,
  ]

  private static handler: ItemStatusHandler<Ring> | null = null

  private gem = ''

  private ticksToKnow = Ring.TICKS_TO_KNOW

  public static initGems(): void {
    Ring.handler = new ItemStatusHandler<Ring>(late.RingKinds.all(), Ring.gems, Ring.images)
  }

  public static save(bundle: Bundle): void {
    Ring.statusHandler().save(bundle)
  }

  public static restore(bundle: Bundle): void {
    Ring.handler = new ItemStatusHandler<Ring>(late.RingKinds.all(), Ring.gems, Ring.images, bundle)
  }

  /** Upstream calls initGems() from Dungeon.init; this also serves as a fallback. */
  private static statusHandler(): ItemStatusHandler<Ring> {
    if (Ring.handler === null) {
      Ring.initGems()
    }
    return Ring.handler as ItemStatusHandler<Ring>
  }

  constructor() {
    super()
    this.syncGem()
  }

  public syncGem(): void {
    const handler = Ring.statusHandler()
    this.image = handler.image(this)
    this.gem = handler.label(this)
  }

  public override actions(hero: Hero): string[] {
    const actions = super.actions(hero)
    actions.push(this.isEquipped(hero) ? Ring.AC_UNEQUIP : Ring.AC_EQUIP)
    return actions
  }

  public override doEquip(hero: Hero): boolean {
    if (hero.belongings.ring1 !== null && hero.belongings.ring2 !== null) {
      const r1 = hero.belongings.ring1 as Ring
      const r2 = hero.belongings.ring2 as Ring
      const ring = this

      GameScene.show(
        new (class extends WndOptions {
          protected override onSelect(index: number): void {
            ring.detach(hero.belongings.backpack)

            const equipped = index === 0 ? r1 : r2
            if (equipped.doUnequip(hero, true, false)) {
              ring.doEquip(hero)
            } else {
              ring.collect(hero.belongings.backpack)
            }
          }
        })(
          Ring.TXT_UNEQUIP_TITLE,
          Ring.TXT_UNEQUIP_MESSAGE,
          Utils.capitalize(r1.toString()),
          Utils.capitalize(r2.toString()),
        ),
      )

      return false
    } else {
      if (hero.belongings.ring1 === null) {
        hero.belongings.ring1 = this
      } else {
        hero.belongings.ring2 = this
      }

      this.detach(hero.belongings.backpack)

      this.activate(hero)

      this.cursedKnown = true
      if (this.cursed) {
        Ring.equipCursed(hero)
        GLog.n('your ' + this.toString() + ' tightens around your finger painfully')
      }

      hero.spendAndNext(Ring.TIME_TO_EQUIP)
      return true
    }
  }

  public activate(ch: Char): void {
    this.buffInstance = this.buff()
    this.buffInstance?.attachTo(ch)
  }

  public override doUnequip(hero: Hero, collect: boolean, single = true): boolean {
    if (super.doUnequip(hero, collect, single)) {
      if (hero.belongings.ring1 === this) {
        hero.belongings.ring1 = null
      } else {
        hero.belongings.ring2 = null
      }

      if (this.buffInstance !== null) {
        hero.remove(this.buffInstance)
      }
      this.buffInstance = null

      return true
    } else {
      return false
    }
  }

  public override isEquipped(hero: Hero): boolean {
    return hero.belongings.ring1 === this || hero.belongings.ring2 === this
  }

  /** A broken ring still works, but only ever at level 1. */
  public override effectiveLevel(): number {
    return this.isBroken() ? 1 : this.getLevel()
  }

  private renewBuff(): void {
    if (this.buffInstance !== null) {
      const owner = this.buffInstance.target
      this.buffInstance.detach()
      this.buffInstance = this.buff()
      this.buffInstance?.attachTo(owner)
    }
  }

  public override getBroken(): void {
    this.renewBuff()
    super.getBroken()
  }

  public override fix(): void {
    super.fix()
    this.renewBuff()
  }

  public override maxDurability(lvl: number = this.getLevel()): number {
    if (lvl <= 1) {
      return INT_MAX
    } else {
      return 100 * (lvl < 16 ? 16 - lvl : 1)
    }
  }

  public isKnown(): boolean {
    return Ring.statusHandler().isKnown(this)
  }

  protected setKnown(): void {
    if (!this.isKnown()) {
      Ring.statusHandler().know(this)
    }

    Badges.validateAllRingsIdentified()
  }

  public override toString(): string {
    return this.levelKnown && this.isBroken() ? 'broken ' + super.toString() : super.toString()
  }

  public override getName(): string {
    return this.isKnown() ? this.name : this.gem + ' ring'
  }

  public override desc(): string {
    return (
      'This metal band is adorned with a large ' +
      this.gem +
      ' gem that glitters in the darkness. Who knows what effect it has when worn?'
    )
  }

  public override info(): string {
    if (Dungeon.hero !== null && this.isEquipped(Dungeon.hero)) {
      return (
        this.desc() +
        '\n\n' +
        'The ' +
        this.getName() +
        ' is on your finger' +
        (this.cursed ? ', and because it is cursed, you are powerless to remove it.' : '.')
      )
    } else if (this.cursed && this.cursedKnown) {
      return this.desc() + '\n\nYou can feel a malevolent magic lurking within the ' + this.getName() + '.'
    } else {
      return this.desc()
    }
  }

  public override isIdentified(): boolean {
    return super.isIdentified() && this.isKnown()
  }

  public override identify(): Item {
    this.setKnown()
    return super.identify()
  }

  public override random(): Item {
    const lvl = Random.IntBetween(1, 3)
    if (Random.Float() < 0.3) {
      this.degradeBy(lvl)
      this.cursed = true
    } else {
      this.upgradeBy(lvl)
    }
    return this
  }

  /** Haggler and thorns are never rolled, so they are never expected to be known. */
  public static allKnown(): boolean {
    return Ring.statusHandler().known().size === late.RingKinds.all().length - 2
  }

  public override price(): number {
    const own = this.defPrice()
    if (own !== null) {
      return own
    }
    return this.considerState(80)
  }

  protected buff(): RingBuff | null {
    return null
  }

  private static readonly UNFAMILIRIARITY = 'unfamiliarity'

  public override storeInBundle(bundle: Bundle): void {
    super.storeInBundle(bundle)
    bundle.put(Ring.UNFAMILIRIARITY, this.ticksToKnow)
  }

  public override restoreFromBundle(bundle: Bundle): void {
    super.restoreFromBundle(bundle)
    if ((this.ticksToKnow = bundle.getInt(Ring.UNFAMILIRIARITY)) === 0) {
      this.ticksToKnow = Ring.TICKS_TO_KNOW
    }
  }

  /** Lets the ring's own buff reach the two private members it needs. */
  public tick(): void {
    if (!this.isIdentified() && --this.ticksToKnow <= 0) {
      const gemName = this.getName()
      this.identify()
      GLog.w(Ring.TXT_IDENTIFY, gemName, this.toString())
      Badges.validateItemLevelAquired(this)
    }

    this.use()
  }
}

/**
 * Upstream `Ring.RingBuff`, a non-static inner class. Every ring's own buff
 * extends this; most add nothing at all, and exist only to be looked for.
 *
 * Like Wand.Charger it is deliberately left out of the class registry: Java
 * cannot reflectively instantiate a non-static inner class either, so
 * upstream's loader drops these from a save and Belongings.restoreFromBundle
 * builds fresh ones by calling activate on each worn ring.
 */
export class RingBuff extends Buff {
  public level: number

  constructor(protected readonly ring: Ring) {
    super()
    this.level = ring.effectiveLevel()
  }

  public override attachTo(target: Char): boolean {
    const hero = target as Hero
    if (late.HeroClasses.has(hero, 'ringTouch') && !this.ring.isKnown()) {
      // A rogue knows a ring by touch.
      ;(this.ring as unknown as { setKnown(): void }).setKnown()
      GLog.i(text('items.rings.Ring.RingBuff.attachTo.log1'), this.ring.getName())
      Badges.validateItemLevelAquired(this.ring)
    }

    return super.attachTo(target)
  }

  public override act(): boolean {
    this.ring.tick()

    this.spend(RingBuff.TICK)

    return true
  }
}

// RingKinds imports every ring, so Ring cannot import it; see late.ts.
bindLate('Ring', Ring)

// Named in content data (a loot category's parent).
registerType('com.watabou.pixeldungeon.items.rings.Ring', Ring)
