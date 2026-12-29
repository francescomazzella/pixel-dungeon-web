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

import type { CellSelectorListener } from '@/pixeldungeon/scenes/CellSelector'
import { MissileSprite } from '@/pixeldungeon/sprites/MissileSprite'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Ballistica } from '@/pixeldungeon/mechanics/Ballistica'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { Degradation } from '@/pixeldungeon/effects/Degradation'
import { Badges } from '@/pixeldungeon/Badges'
import { toInt, type Type } from '@/java/lang'
import { Sample } from '@/watabou/noosa/audio/Sample'
import type { Bundlable, Bundle } from '@/watabou/utils/Bundle'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { Bag } from '@/pixeldungeon/items/bags/Bag'
import { late, optionalLate } from '@/pixeldungeon/late'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import type { Glowing } from '@/pixeldungeon/sprites/ItemSprite'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { registerType } from '@/java/registry'
import { Content } from '@/pixeldungeon/content/Content'
import type { ItemDef } from '@/pixeldungeon/content/types'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { text } from '@/pixeldungeon/content/Strings'

/** Each item's content entry (Item.def), held aside. */
const ITEM_DEFS = new WeakMap<object, ItemDef>()

/**
 * Anything that can sit in a heap or a backpack.
 *
 * Upstream's `level`, `quantity`, `name`, `image` and `durability` are fields
 * shadowed by same-named accessors; TypeScript collapses the two, so the
 * accessors here are `getLevel()`/`setLevel()` and so on (PORTING.md, "Fields
 * and methods sharing a name").
 */
export class Item implements Bundlable {
  private static get TXT_PACK_FULL(): string {
    return text('items.Item.TXT_PACK_FULL')
  }

  private static get TXT_BROKEN(): string {
    return text('items.Item.TXT_BROKEN')
  }

  private static get TXT_GONNA_BREAK(): string {
    return text('items.Item.TXT_GONNA_BREAK')
  }

  private static get TXT_TO_STRING(): string {
    return text('items.Item.TXT_TO_STRING')
  }

  private static get TXT_TO_STRING_X(): string {
    return text('items.Item.TXT_TO_STRING_X')
  }

  private static get TXT_TO_STRING_LVL(): string {
    return text('items.Item.TXT_TO_STRING_LVL')
  }

  private static get TXT_TO_STRING_LVL_X(): string {
    return text('items.Item.TXT_TO_STRING_LVL_X')
  }

  private static readonly DURABILITY_WARNING_LEVEL = 1 / 6

  protected static readonly TIME_TO_THROW = 1.0
  protected static readonly TIME_TO_PICK_UP = 1.0
  protected static readonly TIME_TO_DROP = 0.5

  public static readonly AC_DROP = 'DROP'
  public static readonly AC_THROW = 'THROW'

  public defaultAction = ''

  protected name = 'smth'
  protected image = 0

  public stackable = false
  protected quantity = 1

  private level = 0
  private durability: number = this.maxDurability()
  public levelKnown = false

  public cursed = false
  public cursedKnown = false

  public unique = false

  public actions(_hero: Hero): string[] {
    return [Item.AC_DROP, Item.AC_THROW]
  }

  public doPickUp(hero: Hero): boolean {
    if (this.collect(hero.belongings.backpack)) {
      GameScene.pickUp(this)
      Sample.INSTANCE.play(Assets.SND_ITEM)
      hero.spendAndNext(Item.TIME_TO_PICK_UP)
      return true
    } else {
      return false
    }
  }

  public doDrop(hero: Hero): void {
    hero.spendAndNext(Item.TIME_TO_DROP)
    Dungeon.level.drop(this.detachAll(hero.belongings.backpack), hero.pos).sprite?.drop(hero.pos)
  }

  public doThrow(_hero: Hero): void {
    late.GameScene.selectCell(Item.thrower)
  }

  public execute(hero: Hero, action: string = this.defaultAction): void {
    Item.curUser = hero
    Item.curItem = this

    if (action === Item.AC_DROP) {
      this.doDrop(hero)
    } else if (action === Item.AC_THROW) {
      this.doThrow(hero)
    }
  }

  protected onThrow(cell: number): void {
    const heap = Dungeon.level.drop(this, cell)
    if (!heap.isEmpty()) {
      heap.sprite?.drop()
    }
  }

  public collect(container: Bag | null = null): boolean {
    // Upstream's no-arg overload defaults to the hero's backpack.
    container ??= (Dungeon.hero as Hero).belongings.backpack

    const items = container.items

    if (items.includes(this)) {
      return true
    }

    for (const item of items) {
      const bag = item.asBag()
      if (bag !== null && bag.grab(this)) {
        return this.collect(bag)
      }
    }

    if (this.stackable) {
      const c = this.constructor
      for (const item of items) {
        if (item.constructor === c) {
          item.quantity += this.quantity
          item.updateQuickslot()
          return true
        }
      }
    }

    if (items.length < container.size) {
      Badges.validateItemLevelAquired(this)

      items.push(this)
      late.QuickSlot.refresh()
      items.sort(Item.itemComparator)
      return true
    } else {
      GLog.n(Item.TXT_PACK_FULL, this.getName())
      return false
    }
  }

  /** Upstream keeps the backpack in `Generator.Category` order. */
  private static itemComparator(lhs: Item, rhs: Item): number {
    return late.Generator.order(lhs) - late.Generator.order(rhs)
  }

  public detach(container: Bag): Item | null {
    if (this.quantity <= 0) {
      return null
    } else if (this.quantity === 1) {
      return this.detachAll(container)
    } else {
      this.quantity--
      this.updateQuickslot()

      const detached = new (this.constructor as Type<Item>)()
      detached.onDetach()
      return detached
    }
  }

  public detachAll(container: Bag): Item {
    for (const item of [...container.items]) {
      if (item === this) {
        const index = container.items.indexOf(this)
        container.items.splice(index, 1)
        item.onDetach()
        late.QuickSlot.refresh()
        return this
      } else {
        const bag = item.asBag()
        if (bag !== null && bag.contains(this)) {
          return this.detachAll(bag)
        }
      }
    }

    return this
  }

  protected onDetach(): void {}

  /**
   * Upstream tests `item instanceof Bag` inside Item itself; Bag extends Item,
   * so importing it here would break the module cycle (PORTING.md, "A base
   * class must not import its subclass").
   */
  public asBag(): Bag | null {
    return null
  }

  public getLevel(): number {
    return this.level
  }

  public setLevel(value: number): void {
    this.level = value
  }

  public effectiveLevel(): number {
    return this.isBroken() ? 0 : this.level
  }

  public upgrade(): Item {
    this.cursed = false
    this.cursedKnown = true

    this.level++
    this.fix()

    return this
  }

  /** Upstream's `final upgrade( int n )`; renamed, an overload cannot be final here. */
  public upgradeBy(n: number): Item {
    for (let i = 0; i < n; i++) {
      this.upgrade()
    }

    return this
  }

  public degrade(): Item {
    this.level--
    this.fix()

    return this
  }

  /** Upstream's `final degrade( int n )`. */
  public degradeBy(n: number): Item {
    for (let i = 0; i < n; i++) {
      this.degrade()
    }

    return this
  }

  public use(): void {
    if (this.level > 0 && !this.isBroken()) {
      const threshold = toInt(this.maxDurability() * Item.DURABILITY_WARNING_LEVEL)
      if (this.durability-- >= threshold && threshold > this.durability && this.levelKnown) {
        GLog.w(Item.TXT_GONNA_BREAK, this.getName())
      }
      if (this.isBroken()) {
        this.getBroken()
        if (this.levelKnown) {
          GLog.n(Item.TXT_BROKEN, this.getName())
          Dungeon.hero?.interrupt()

          const sprite = Dungeon.hero?.sprite
          if (sprite?.parent != null) {
            const point = sprite.center().offset(0, -16)
            // The specks draw a picture of whatever just broke.
            const Weapon = optionalLate('Weapon')
            const Armor = optionalLate('Armor')
            const Ring = optionalLate('Ring')
            const Wand = optionalLate('Wand')
            if (Weapon !== null && this instanceof Weapon) {
              sprite.parent.add(Degradation.weapon(point))
            } else if (Armor !== null && this instanceof Armor) {
              sprite.parent.add(Degradation.armor(point))
            } else if (Ring !== null && this instanceof Ring) {
              sprite.parent.add(Degradation.ring(point))
            } else if (Wand !== null && this instanceof Wand) {
              sprite.parent.add(Degradation.wand(point))
            }
          }
          Sample.INSTANCE.play(Assets.SND_DEGRADE)
        }
      }
    }
  }

  public isBroken(): boolean {
    return this.durability <= 0
  }

  public getBroken(): void {}

  public fix(): void {
    this.durability = this.maxDurability()
  }

  public polish(): void {
    if (this.durability < this.maxDurability()) {
      this.durability++
    }
  }

  public getDurability(): number {
    return this.durability
  }

  /** Upstream `maxDurability( int lvl )` and its no-arg `final` overload in one. */
  public maxDurability(_lvl: number = this.level): number {
    return 1
  }

  public visiblyUpgraded(): number {
    return this.levelKnown ? this.level : 0
  }

  public visiblyCursed(): boolean {
    return this.cursed && this.cursedKnown
  }

  public visiblyBroken(): boolean {
    return this.levelKnown && this.isBroken()
  }

  public isUpgradable(): boolean {
    return true
  }

  public isIdentified(): boolean {
    return this.levelKnown && this.cursedKnown
  }

  public isEquipped(_hero: Hero): boolean {
    return false
  }

  public identify(): Item {
    this.levelKnown = true
    this.cursedKnown = true

    return this
  }

  public static evoke(hero: Hero): void {
    hero.sprite?.emitter()?.burst(Speck.factory(Speck.EVOKE), 5)
  }

  public toString(): string {
    if (this.levelKnown && this.level !== 0) {
      if (this.quantity > 1) {
        return Utils.format(Item.TXT_TO_STRING_LVL_X, this.getName(), this.level, this.quantity)
      } else {
        return Utils.format(Item.TXT_TO_STRING_LVL, this.getName(), this.level)
      }
    } else {
      if (this.quantity > 1) {
        return Utils.format(Item.TXT_TO_STRING_X, this.getName(), this.quantity)
      } else {
        return Utils.format(Item.TXT_TO_STRING, this.getName())
      }
    }
  }

  public getName(): string {
    return this.name
  }

  /** Upstream's `final trueName()`: the name before any unidentified alias. */
  public trueName(): string {
    return this.name
  }

  public getImage(): number {
    return this.image
  }

  public glowing(): Glowing | null {
    return null
  }

  public info(): string {
    return this.desc()
  }

  public desc(): string {
    return this.def?.desc ?? ''
  }

  public getQuantity(): number {
    return this.quantity
  }

  public setQuantity(value: number): void {
    this.quantity = value
  }

  public price(): number {
    return this.defPrice() ?? 0
  }

  // ---- Content (PORTING.md, "Content as data") ------------------------------

  /**
   * This item's entry in the content, its parents' laid under it. Held aside
   * (not a field), so it stays out of copies and anything that walks fields.
   */
  protected get def(): ItemDef | null {
    return ITEM_DEFS.get(this) ?? null
  }

  /** Called after `super()`: takes this class's entry from the content. */
  protected useDef(id: string): void {
    const def = Content.item(id)
    const below = this.def
    ITEM_DEFS.set(this, below === null ? def : { ...below, ...def })
    this.applyDef(def)
  }

  /** What an entry sets on the item; subclasses add their own fields. */
  protected applyDef(def: ItemDef): void {
    if (def.name !== undefined) this.name = def.name
    if (def.image !== undefined) {
      this.image = typeof def.image === 'number' ? def.image : ItemSpriteSheet.named(def.image)
    }
    if (def.stackable !== undefined) this.stackable = def.stackable
    if (def.unique !== undefined) this.unique = def.unique
  }

  /** The entry's price, for the stack; null if the entry gives none. */
  protected defPrice(): number | null {
    const def = this.def
    if (def?.price === undefined) {
      return null
    }
    return def.priceEach === true ? def.price * this.quantity : def.price
  }

  public considerState(price: number): number {
    if (this.cursed && this.cursedKnown) {
      price = toInt(price / 2)
    }
    if (this.levelKnown) {
      if (this.level > 0) {
        price *= this.level + 1
        if (this.isBroken()) {
          price = toInt(price / 2)
        }
      } else if (this.level < 0) {
        price = toInt(price / (1 - this.level))
      }
    }
    if (price < 1) {
      price = 1
    }

    return price
  }

  public static virtual(cl: Type<Item>): Item {
    const item = new cl()
    item.quantity = 0
    return item
  }

  public random(): Item {
    return this
  }

  public status(): string | null {
    return this.quantity !== 1 ? String(this.quantity) : null
  }

  public updateQuickslot(): void {
    const quickSlot = late.QuickSlot
    if (this.stackable) {
      const cl = this.constructor
      if (quickSlot.primaryValue === cl || quickSlot.secondaryValue === cl) {
        quickSlot.refresh()
      }
    } else if (quickSlot.primaryValue === this || quickSlot.secondaryValue === this) {
      quickSlot.refresh()
    }
  }

  private static readonly QUANTITY = 'quantity'
  private static readonly LEVEL = 'level'
  private static readonly LEVEL_KNOWN = 'levelKnown'
  private static readonly CURSED = 'cursed'
  private static readonly CURSED_KNOWN = 'cursedKnown'
  private static readonly DURABILITY = 'durability'

  public storeInBundle(bundle: Bundle): void {
    bundle.put(Item.QUANTITY, this.quantity)
    bundle.put(Item.LEVEL, this.level)
    bundle.put(Item.LEVEL_KNOWN, this.levelKnown)
    bundle.put(Item.CURSED, this.cursed)
    bundle.put(Item.CURSED_KNOWN, this.cursedKnown)
    if (this.isUpgradable()) {
      bundle.put(Item.DURABILITY, this.durability)
    }
    late.QuickSlot.saveItem(bundle, this)
  }

  public restoreFromBundle(bundle: Bundle): void {
    this.quantity = bundle.getInt(Item.QUANTITY)
    this.levelKnown = bundle.getBoolean(Item.LEVEL_KNOWN)
    this.cursedKnown = bundle.getBoolean(Item.CURSED_KNOWN)

    const level = bundle.getInt(Item.LEVEL)
    if (level > 0) {
      this.upgradeBy(level)
    } else if (level < 0) {
      this.degradeBy(-level)
    }

    this.cursed = bundle.getBoolean(Item.CURSED)

    if (this.isUpgradable()) {
      this.durability = bundle.getInt(Item.DURABILITY)
    }

    late.QuickSlot.restoreItem(bundle, this)
  }

  /** Throws this at a cell: it flies as far as the first thing in the way. */
  public cast(user: Hero, dst: number): void {
    const cell = Ballistica.cast(user.pos, dst, false, true)
    user.sprite?.zap(cell)
    user.busy()

    Sample.INSTANCE.play(Assets.SND_MISS, 0.6, 0.6, 1.5)

    const enemy = Actor.findChar(cell)
    late.QuickSlot.target(this, enemy)

    // Upstream's own "FIXME!!!": a missile weapon's speed is read here.
    let delay = Item.TIME_TO_THROW
    if (this instanceof late.MissileWeapon) {
      delay *= this.speedFactor(user)
      if (enemy !== null) {
        // The sniper's mark halves the time to throw at its target -- and is
        // spent by any throw at all.
        const mark = user.buff(late.SnipersMark)
        if (mark !== null) {
          if (mark.object === enemy.id()) {
            delay *= 0.5
          }
          user.remove(mark)
        }
      }
    }
    const finalDelay = delay

    const sprite = user.sprite?.parent?.recycle(MissileSprite) as MissileSprite | null | undefined
    if (sprite === null || sprite === undefined) {
      // No scene to fly through: land it at once.
      this.detach(user.belongings.backpack)?.onThrow(cell)
      user.spendAndNext(finalDelay)
      return
    }
    sprite.reset(user.pos, cell, this, {
      call: () => {
        this.detach(user.belongings.backpack)?.onThrow(cell)
        user.spendAndNext(finalDelay)
      },
    })
  }

  protected static curUser: Hero | null = null
  protected static curItem: Item | null = null

  protected static readonly thrower: CellSelectorListener = {
    onSelect(target: number | null): void {
      if (target !== null) {
        Item.curItem?.cast(Item.curUser as Hero, target)
      }
    },
    prompt(): string {
      return 'Choose direction of throw'
    },
  }
}

// Named in content data (a loot category's parent).
registerType('com.watabou.pixeldungeon.items.Item', Item)
