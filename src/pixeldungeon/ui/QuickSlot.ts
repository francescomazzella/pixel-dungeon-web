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

import type { NoArgType } from '@/java/lang'
import { forName, nameOfClass } from '@/java/registry'
import { Image } from '@/watabou/noosa/Image'
import { Button } from '@/watabou/noosa/ui/Button'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { DungeonTilemap } from '@/pixeldungeon/DungeonTilemap'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Char } from '@/pixeldungeon/actors/Char'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Item } from '@/pixeldungeon/items/Item'
import { bindLate, late } from '@/pixeldungeon/late'
import { Ballistica } from '@/pixeldungeon/mechanics/Ballistica'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { HealthIndicator } from './HealthIndicator'
import { Icons } from './Icons'
import { ItemSlot } from './ItemSlot'
import { text } from '@/pixeldungeon/content/Strings'

/** What a quickslot holds: one particular item, or — for stackables — a kind of item. */
export type QuickSlotValue = Item | NoArgType<Item> | null

/**
 * The toolbar slot that uses an item in one tap, auto-targeting the nearest
 * enemy in a clear line for things that are thrown or zapped.
 *
 */
export class QuickSlot extends Button {
  private static get TXT_SELECT_ITEM(): string {
    return text('ui.QuickSlot.TXT_SELECT_ITEM')
  }

  private static primarySlot: QuickSlot | null = null
  private static secondarySlot: QuickSlot | null = null

  private itemInSlot: Item | null = null
  private slot!: ItemSlot

  private crossB!: Image
  private crossM!: Image

  private targeting = false

  private static lastTarget: Char | null = null
  public static primaryValue: QuickSlotValue = null
  public static secondaryValue: QuickSlotValue = null

  public primary(): void {
    QuickSlot.primarySlot = this
    this.item(this.select())
  }

  public secondary(): void {
    QuickSlot.secondarySlot = this
    this.item(this.select())
  }

  public override destroy(): void {
    super.destroy()

    if (this === QuickSlot.primarySlot) {
      QuickSlot.primarySlot = null
    } else {
      QuickSlot.secondarySlot = null
    }

    QuickSlot.lastTarget = null
  }

  protected override createChildren(): void {
    super.createChildren()

    const quickSlot = this
    // Upstream's anonymous ItemSlot, as a class expression (see ItemSlot).
    this.slot = new (class extends ItemSlot {
      protected override onClick(): void {
        quickSlot.use()
      }

      protected override onLongClick(): boolean {
        return quickSlot.onLongClick()
      }

      protected override onTouchDown(): void {
        this.icon.lightness(0.7)
      }

      protected override onTouchUp(): void {
        this.icon.resetColor()
      }
    })()
    this.add(this.slot)

    this.crossB = Icons.get('TARGET')
    this.crossB.visible = false
    this.add(this.crossB)

    this.crossM = new Image()
    this.crossM.copy(this.crossB)
  }

  /** A tap on the slot: use its item, or, aiming, fire at the last target. */
  private use(): void {
    if (this.targeting && QuickSlot.lastTarget !== null) {
      GameScene.handleCell(QuickSlot.lastTarget.pos)
    } else {
      this.useTargeting()
      this.select()?.execute(Dungeon.hero as Hero)
    }
  }

  /**
   * The keyboard's 1 and 2 (KeyBindings): a tap on the primary or secondary
   * slot, if it is showing and enabled. Web addition (PORTING.md, "Divergences").
   */
  public static use(primary: boolean): void {
    const slot = primary ? QuickSlot.primarySlot : QuickSlot.secondarySlot
    if (slot !== null && slot.visible && slot.parent?.visible !== false && slot.slot.active) {
      slot.use()
    }
  }

  protected override layout(): void {
    super.layout()

    this.slot.fill(this)

    this.crossB.x = PixelScene.alignUI(this.x + (this.width - this.crossB.width) / 2)
    this.crossB.y = PixelScene.alignUI(this.y + (this.height - this.crossB.height) / 2)
  }

  protected override onClick(): void {
    GameScene.selectItem(this, 'QUICKSLOT', QuickSlot.TXT_SELECT_ITEM)
  }

  protected override onLongClick(): boolean {
    GameScene.selectItem(this, 'QUICKSLOT', QuickSlot.TXT_SELECT_ITEM)
    return true
  }

  private select(): Item | null {
    const content = this === QuickSlot.primarySlot ? QuickSlot.primaryValue : QuickSlot.secondaryValue
    if (content instanceof Item) {
      return content
    } else if (content !== null) {
      const item = (Dungeon.hero as Hero).belongings.getItem(content)
      return item !== null ? item : Item.virtual(content)
    } else {
      return null
    }
  }

  /** Upstream's `WndBag.Listener`: a stackable is remembered by its class. */
  public onSelect(item: Item | null): void {
    if (item !== null) {
      const value = item.stackable ? (item.constructor as NoArgType<Item>) : item
      if (this === QuickSlot.primarySlot) {
        QuickSlot.primaryValue = value
      } else {
        QuickSlot.secondaryValue = value
      }
      QuickSlot.refresh()
    }
  }

  public item(item: Item | null): void {
    this.slot.item(item)
    this.itemInSlot = item
    this.enableSlot()
  }

  public enable(value: boolean): void {
    this.active = value
    if (value) {
      this.enableSlot()
    } else {
      this.slot.enable(false)
    }
  }

  private enableSlot(): void {
    const hero = Dungeon.hero as Hero
    const item = this.itemInSlot
    this.slot.enable(
      item !== null &&
        item.getQuantity() > 0 &&
        (hero.belongings.backpack.contains(item) || item.isEquipped(hero)),
    )
  }

  private useTargeting(): void {
    const hero = Dungeon.hero as Hero
    let lastTarget = QuickSlot.lastTarget

    this.targeting = lastTarget !== null && lastTarget.isAlive() && Dungeon.visible[lastTarget.pos]

    if (this.targeting && lastTarget !== null) {
      const pos = Ballistica.cast(hero.pos, lastTarget.pos, false, true)
      if (pos !== lastTarget.pos) {
        lastTarget = null
        this.targeting = false
      }
    }

    if (!this.targeting) {
      const n = hero.countVisibleEnemies()
      for (let i = 0; i < n; i++) {
        const enemy = hero.visibleEnemy(i)
        const pos = Ballistica.cast(hero.pos, enemy.pos, false, true)
        if (pos === enemy.pos) {
          lastTarget = enemy
          this.targeting = true
          break
        }
      }
    }

    if (this.targeting && lastTarget !== null) {
      if (Actor.allActors().has(lastTarget) && lastTarget.sprite?.parent) {
        lastTarget.sprite.parent.add(this.crossM)
        this.crossM.setPoint(DungeonTilemap.tileToWorld(lastTarget.pos))
        this.crossB.visible = true
      } else {
        lastTarget = null
      }
    }

    QuickSlot.lastTarget = lastTarget
  }

  public static refresh(): void {
    const primary = QuickSlot.primarySlot
    if (primary !== null) {
      primary.item(primary.select())
    }
    const secondary = QuickSlot.secondarySlot
    if (secondary !== null) {
      secondary.item(secondary.select())
    }
  }

  public static target(_item: Item, target: Char | null): void {
    if (target !== (Dungeon.hero as Char | null)) {
      QuickSlot.lastTarget = target
      HealthIndicator.instance?.setTarget(target)
    }
  }

  public static cancel(): void {
    for (const slot of [QuickSlot.primarySlot, QuickSlot.secondarySlot]) {
      if (slot !== null && slot.targeting) {
        slot.crossB.visible = false
        slot.crossM.removeSelf()
        slot.targeting = false
      }
    }
  }

  private static readonly QUICKSLOT1 = 'quickslot'
  private static readonly QUICKSLOT2 = 'quickslot2'

  /** Upstream `save( Bundle )`: a slot holding a kind of item saves the class name. */
  public static save(bundle: Bundle): void {
    const stuff = (Dungeon.hero as Hero).belongings

    const primary = QuickSlot.primaryValue
    if (typeof primary === 'function' && stuff.getItem(primary) !== null) {
      bundle.put(QuickSlot.QUICKSLOT1, nameOfClass(primary) ?? '')
    }
    const secondary = QuickSlot.secondaryValue
    // Only while the second slot is shown. Toolbar comes through `late`: it
    // imports this class.
    if (
      typeof secondary === 'function' &&
      stuff.getItem(secondary) !== null &&
      late.Toolbar.secondQuickslot()
    ) {
      bundle.put(QuickSlot.QUICKSLOT2, nameOfClass(secondary) ?? '')
    }
  }

  /** Upstream `save( Bundle, Item )`: a slot holding one item flags it in the item's own bundle. */
  public static saveItem(bundle: Bundle, item: Item): void {
    if (item === QuickSlot.primaryValue) {
      bundle.put(QuickSlot.QUICKSLOT1, true)
    }
    if (item === QuickSlot.secondaryValue && late.Toolbar.secondQuickslot()) {
      bundle.put(QuickSlot.QUICKSLOT2, true)
    }
  }

  public static restore(bundle: Bundle): void {
    QuickSlot.primaryValue = null
    QuickSlot.secondaryValue = null

    const primary = bundle.getString(QuickSlot.QUICKSLOT1)
    if (primary) {
      QuickSlot.primaryValue = (forName(primary) as NoArgType<Item> | null) ?? null
    }

    const secondary = bundle.getString(QuickSlot.QUICKSLOT2)
    if (secondary) {
      QuickSlot.secondaryValue = (forName(secondary) as NoArgType<Item> | null) ?? null
    }
  }

  public static restoreItem(bundle: Bundle, item: Item): void {
    if (bundle.getBoolean(QuickSlot.QUICKSLOT1)) {
      QuickSlot.primaryValue = item
    }
    if (bundle.getBoolean(QuickSlot.QUICKSLOT2)) {
      QuickSlot.secondaryValue = item
    }
  }

  public static compress(): void {
    if (
      (QuickSlot.primaryValue === null && QuickSlot.secondaryValue !== null) ||
      QuickSlot.primaryValue === QuickSlot.secondaryValue
    ) {
      QuickSlot.primaryValue = QuickSlot.secondaryValue
      QuickSlot.secondaryValue = null
    }
  }
}

// Item refreshes the quickslot through `late`; see late.ts.
bindLate('QuickSlot', QuickSlot)
