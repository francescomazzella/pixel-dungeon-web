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

import { BitmapText } from '@/watabou/noosa/BitmapText'
import { Button } from '@/watabou/noosa/ui/Button'
import { Item } from '@/pixeldungeon/items/Item'
import { late } from '@/pixeldungeon/late'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { ItemSprite } from '@/pixeldungeon/sprites/ItemSprite'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { text } from '@/pixeldungeon/content/Strings'

/** A stand-in item that only has an image: what a chest or a tomb shows in a slot. */
function virtualItem(image: number): Item {
  // A class expression, evaluated on first use: ItemSlot is reached from
  // GameScene, which Item itself imports (PORTING.md, "Subclass through a class
  // expression inside a cycle").
  const Virtual = class extends Item {
    public override getImage(): number {
      return image
    }
  }
  return new Virtual()
}

/**
 * An item's icon with its three corner labels: quantity, strength requirement
 * and upgrade level.
 *
 * Reaches `Armor`, `Weapon` and `MeleeWeapon` through `late` for its type
 * checks: importing them would put Item's own subclasses on a cycle through
 * GameScene back to Item.
 */
export class ItemSlot extends Button {
  public static readonly DEGRADED = 0xff4444
  public static readonly UPGRADED = 0x44ff44
  public static readonly WARNING = 0xff8800

  private static readonly ENABLED = 1.0
  private static readonly DISABLED = 0.3

  protected icon!: ItemSprite
  protected topLeft!: BitmapText
  protected topRight!: BitmapText
  protected bottomRight!: BitmapText

  private static get TXT_STRENGTH(): string {
    return text('ui.ItemSlot.TXT_STRENGTH')
  }

  private static get TXT_TYPICAL_STR(): string {
    return text('ui.ItemSlot.TXT_TYPICAL_STR')
  }

  private static get TXT_LEVEL(): string {
    return text('ui.ItemSlot.TXT_LEVEL')
  }

  private static get TXT_CURSED(): string {
    return text('ui.ItemSlot.TXT_CURSED')
  }

  // Upstream's special "virtual items", built on first use (see virtualItem).
  private static virtuals = new Map<string, Item>()

  public static get CHEST(): Item {
    return ItemSlot.virtual('CHEST', ItemSpriteSheet.CHEST)
  }

  public static get LOCKED_CHEST(): Item {
    return ItemSlot.virtual('LOCKED_CHEST', ItemSpriteSheet.LOCKED_CHEST)
  }

  public static get TOMB(): Item {
    return ItemSlot.virtual('TOMB', ItemSpriteSheet.TOMB)
  }

  public static get SKELETON(): Item {
    return ItemSlot.virtual('SKELETON', ItemSpriteSheet.BONES)
  }

  private static virtual(key: string, image: number): Item {
    let item = ItemSlot.virtuals.get(key)
    if (item === undefined) {
      item = virtualItem(image)
      ItemSlot.virtuals.set(key, item)
    }
    return item
  }

  /** Upstream `ItemSlot()` and `ItemSlot( Item )`. */
  constructor(item: Item | null = null) {
    super()
    if (item !== null) {
      this.item(item)
    }
  }

  protected override createChildren(): void {
    super.createChildren()

    this.icon = new ItemSprite()
    this.add(this.icon)

    this.topLeft = new BitmapText('', PixelScene.font1x)
    this.add(this.topLeft)

    this.topRight = new BitmapText('', PixelScene.font1x)
    this.add(this.topRight)

    this.bottomRight = new BitmapText('', PixelScene.font1x)
    this.add(this.bottomRight)
  }

  protected override layout(): void {
    super.layout()

    this.icon.x = this.x + (this.width - this.icon.width) / 2
    this.icon.y = this.y + (this.height - this.icon.height) / 2

    this.topLeft.x = this.x
    this.topLeft.y = this.y

    this.topRight.x = this.x + (this.width - this.topRight.width)
    this.topRight.y = this.y

    this.bottomRight.x = this.x + (this.width - this.bottomRight.width)
    this.bottomRight.y = this.y + (this.height - this.bottomRight.height)
  }

  public item(item: Item | null): void {
    if (item === null) {
      this.active = false
      this.icon.visible = this.topLeft.visible = this.topRight.visible = this.bottomRight.visible = false
      return
    }

    this.active = true
    this.icon.visible = this.topLeft.visible = this.topRight.visible = this.bottomRight.visible = true

    this.icon.view(item.getImage(), item.glowing())

    this.topLeft.setText(item.status() ?? '')

    const isArmor = item instanceof late.Armor
    const isWeapon = item instanceof late.Weapon
    if (isArmor || isWeapon) {
      if (item.levelKnown || (isWeapon && !(item instanceof late.MeleeWeapon))) {
        const str = (item as unknown as { STR: number }).STR
        this.topRight.setText(Utils.format(ItemSlot.TXT_STRENGTH, str))
        const hero = late.Dungeon.hero
        if (hero !== null && str > hero.getSTR()) {
          this.topRight.hardlightColor(ItemSlot.DEGRADED)
        } else {
          this.topRight.resetColor()
        }
      } else {
        const typical = (item as unknown as { typicalSTR(): number }).typicalSTR()
        this.topRight.setText(Utils.format(ItemSlot.TXT_TYPICAL_STR, typical))
        this.topRight.hardlightColor(ItemSlot.WARNING)
      }
      this.topRight.measure()
    } else {
      this.topRight.setText('')
    }

    const level = item.visiblyUpgraded()
    if (level !== 0 || (item.cursed && item.cursedKnown)) {
      this.bottomRight.setText(
        item.levelKnown ? Utils.format(ItemSlot.TXT_LEVEL, level) : ItemSlot.TXT_CURSED,
      )
      this.bottomRight.measure()
      this.bottomRight.hardlightColor(
        level > 0 ? (item.isBroken() ? ItemSlot.WARNING : ItemSlot.UPGRADED) : ItemSlot.DEGRADED,
      )
    } else {
      this.bottomRight.setText('')
    }

    this.layout()
  }

  public enable(value: boolean): void {
    this.active = value

    const alpha = value ? ItemSlot.ENABLED : ItemSlot.DISABLED
    this.icon.setAlpha(alpha)
    this.topLeft.setAlpha(alpha)
    this.topRight.setAlpha(alpha)
    this.bottomRight.setAlpha(alpha)
  }

  public showParams(value: boolean): void {
    if (value) {
      this.add(this.topRight)
      this.add(this.bottomRight)
    } else {
      this.remove(this.topRight)
      this.remove(this.bottomRight)
    }
  }
}
