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

import { toInt, type NoArgType } from '@/java/lang'
import { skipped } from '@/java/notPorted'
import { TextureCache } from '@/watabou/gltextures/TextureCache'
import { ColorBlock } from '@/watabou/noosa/ColorBlock'
import type { Image } from '@/watabou/noosa/Image'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { GameMath } from '@/watabou/utils/misc'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { PixelDungeon } from '@/pixeldungeon/PixelDungeon'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { Bag } from '@/pixeldungeon/items/bags/Bag'
import { Item } from '@/pixeldungeon/items/Item'
import { bindLate, late } from '@/pixeldungeon/late'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Icons } from '@/pixeldungeon/ui/Icons'
import { ItemSlot } from '@/pixeldungeon/ui/ItemSlot'
import { QuickSlot } from '@/pixeldungeon/ui/QuickSlot'
import { WndItem } from './WndItem'
import { Tab, WndTabbed } from './WndTabbed'

/** Upstream `WndBag.Mode`: which items a selection may pick. */
export type WndBagMode =
  | 'ALL'
  | 'UNIDENTIFED'
  | 'UPGRADEABLE'
  | 'QUICKSLOT'
  | 'FOR_SALE'
  | 'WEAPON'
  | 'ARMOR'
  | 'ENCHANTABLE'
  | 'WAND'
  | 'SEED'

/** Upstream `WndBag.Listener`. */
export interface WndBagListener {
  onSelect(item: Item | null): void
}

/**
 * The backpack: equipment first, then the bag's items, the empty slots, and the
 * gold total in the last cell. Tapping an item opens its WndItem, or — when the
 * window was opened to pick something — hands it to the listener.
 *
 * WndBag is reached from GameScene (through the toolbar and quickslot), which
 * Item imports. So it takes `Gold`, `Armor` and `MeleeWeapon` through `late`,
 * avoids importing Belongings, and builds its Item and ItemSlot subclasses as
 * class expressions on first use.
 */
export class WndBag extends WndTabbed {
  protected static readonly COLS_P = 4
  protected static readonly COLS_L = 6

  protected static readonly SLOT_SIZE = 28
  protected static readonly SLOT_MARGIN = 1

  protected static readonly TAB_WIDTH = 25

  protected static readonly TITLE_HEIGHT = 12

  public readonly listener: WndBagListener | null
  public readonly mode: WndBagMode
  private title: string | null

  private nCols: number
  private nRows: number

  protected count = 0
  protected col = 0
  protected row = 0

  private static lastMode: WndBagMode | null = null
  /** Upstream's static `lastBag` field; the name is taken by the `lastBag(...)` factory. */
  public static lastBagOpened: Bag | null = null

  constructor(bag: Bag, listener: WndBagListener | null, mode: WndBagMode, title: string | null) {
    super()

    this.listener = listener
    this.mode = mode
    this.title = title

    WndBag.lastMode = mode
    WndBag.lastBagOpened = bag

    const hero = Dungeon.hero as Hero
    // Upstream reads Belongings.BACKPACK_SIZE, which is the backpack's size.
    const backpackSize = hero.belongings.backpack.size

    this.nCols = PixelDungeon.landscape() ? WndBag.COLS_L : WndBag.COLS_P
    this.nRows =
      toInt((backpackSize + 4 + 1) / this.nCols) + ((backpackSize + 4 + 1) % this.nCols > 0 ? 1 : 0)

    const slotsWidth = WndBag.SLOT_SIZE * this.nCols + WndBag.SLOT_MARGIN * (this.nCols - 1)
    const slotsHeight = WndBag.SLOT_SIZE * this.nRows + WndBag.SLOT_MARGIN * (this.nRows - 1)

    const txtTitle = PixelScene.createText(title !== null ? title : Utils.capitalize(bag.getName()), 9)
    txtTitle.hardlightColor(WndBag.TITLE_COLOR)
    txtTitle.measure()
    txtTitle.x = toInt((slotsWidth - txtTitle.getWidth()) / 2)
    txtTitle.y = toInt((WndBag.TITLE_HEIGHT - txtTitle.getHeight()) / 2)
    this.add(txtTitle)

    this.placeItems(bag)

    this.resize(slotsWidth, slotsHeight + WndBag.TITLE_HEIGHT)

    const stuff = hero.belongings
    const bags: (Bag | null)[] = [
      stuff.backpack,
      stuff.getItem(late.SeedPouch),
      stuff.getItem(late.ScrollHolder),
      stuff.getItem(late.WandHolster),
      stuff.getItem(late.Keyring),
    ]

    for (const b of bags) {
      if (b === null) {
        continue
      }
      const tab = new BagTab(this, b)
      tab.setSize(WndBag.TAB_WIDTH, this.tabHeight())
      this.addTab(tab)

      tab.select(b === bag)
    }
  }

  public static lastBag(listener: WndBagListener | null, mode: WndBagMode, title: string | null): WndBag {
    const backpack = (Dungeon.hero as Hero).belongings.backpack
    const last = WndBag.lastBagOpened
    if (mode === WndBag.lastMode && last !== null && backpack.contains(last)) {
      return new WndBag(last, listener, mode, title)
    } else {
      return new WndBag(backpack, listener, mode, title)
    }
  }

  public static seedPouch(listener: WndBagListener | null, mode: WndBagMode, title: string | null): WndBag {
    const pouch = (Dungeon.hero as Hero).belongings.getItem(late.SeedPouch)
    return pouch !== null
      ? new WndBag(pouch, listener, mode, title)
      : new WndBag((Dungeon.hero as Hero).belongings.backpack, listener, mode, title)
  }

  protected placeItems(container: Bag): void {
    const hero = Dungeon.hero as Hero

    // Equipped items
    const stuff = hero.belongings
    this.placeItem(stuff.weapon !== null ? stuff.weapon : placeholder(ItemSpriteSheet.WEAPON))
    this.placeItem(stuff.armor !== null ? stuff.armor : placeholder(ItemSpriteSheet.ARMOR))
    this.placeItem(stuff.ring1 !== null ? stuff.ring1 : placeholder(ItemSpriteSheet.RING))
    this.placeItem(stuff.ring2 !== null ? stuff.ring2 : placeholder(ItemSpriteSheet.RING))

    const backpack = container === stuff.backpack
    if (!backpack) {
      this.count = this.nCols
      this.col = 0
      this.row = 1
    }

    // Items in the bag
    for (const item of container.items) {
      this.placeItem(item)
    }

    // Free space
    while (this.count - (backpack ? 4 : this.nCols) < container.size) {
      this.placeItem(null)
    }

    // Gold in the backpack
    if (backpack) {
      this.row = this.nRows - 1
      this.col = this.nCols - 1
      this.placeItem(new late.Gold(Dungeon.gold))
    }
  }

  protected placeItem(item: Item | null): void {
    const x = this.col * (WndBag.SLOT_SIZE + WndBag.SLOT_MARGIN)
    const y = WndBag.TITLE_HEIGHT + this.row * (WndBag.SLOT_SIZE + WndBag.SLOT_MARGIN)

    this.add(itemButton(this, item).setPos(x, y))

    if (++this.col >= this.nCols) {
      this.col = 0
      this.row++
    }

    this.count++
  }

  public override onMenuPressed(): void {
    if (this.listener === null) {
      this.hide()
    }
  }

  public override onBackPressed(): void {
    this.listener?.onSelect(null)
    super.onBackPressed()
  }

  public override onClick(tab: Tab): void {
    this.hide()
    GameScene.show(new WndBag((tab as BagTab).bag, this.listener, this.mode, this.title))
  }

  protected override tabHeight(): number {
    return 20
  }
}

class BagTab extends Tab {
  private icon: Image

  public readonly bag: Bag

  constructor(owner: WndBag, bag: Bag) {
    super(owner)

    this.bag = bag

    this.icon = this.iconFor()
    this.add(this.icon)
  }

  public override select(value: boolean): void {
    super.select(value)
    this.icon.am = this.selected ? 1.0 : 0.6
  }

  protected override layout(): void {
    super.layout()

    // `icon` is still undefined if layout runs during construction.
    const icon = this.icon
    if (icon === undefined) {
      return
    }

    icon.copy(this.iconFor())
    icon.x = this.x + (this.width - icon.width) / 2
    icon.y = this.y + (this.height - icon.height) / 2 - 2 - (this.selected ? 0 : 1)
    if (!this.selected && icon.y < this.y + Tab.CUT) {
      const frame = icon.getFrame()
      frame.top += (this.y + Tab.CUT - icon.y) / icon.texture.height
      icon.frame(frame)
      icon.y = this.y + Tab.CUT
    }
  }

  private iconFor(): Image {
    if (this.bag instanceof late.SeedPouch) {
      return Icons.get('SEED_POUCH')
    } else if (this.bag instanceof late.ScrollHolder) {
      return Icons.get('SCROLL_HOLDER')
    } else if (this.bag instanceof late.WandHolster) {
      return Icons.get('WAND_HOLSTER')
    } else if (this.bag instanceof late.Keyring) {
      return Icons.get('KEYRING')
    } else {
      return Icons.get('BACKPACK')
    }
  }
}

type PlaceholderType = new (image: number) => Item

let placeholderClass: PlaceholderType | null = null

/** Upstream `WndBag.Placeholder`: the greyed-out icon in an empty equipment slot. */
function placeholder(image: number): Item {
  placeholderClass ??= class extends Item {
    constructor(image: number) {
      super()
      // Upstream nulls the name; ItemButton reads an empty one as "placeholder".
      this.name = ''
      this.image = image
    }

    public override isIdentified(): boolean {
      return true
    }

    public override isEquipped(_hero: Hero): boolean {
      return true
    }
  }
  return new placeholderClass(image)
}

/**
 * Whether a slot of the given item takes a tap in the given mode: upstream's
 * condition inside `ItemButton.item`, lifted out so a test can ask it
 * without building the slot's textures.
 */
export function selectable(mode: WndBagMode, item: Item, hero: Hero): boolean {
  return (
    (mode === 'QUICKSLOT' && item.defaultAction !== '') ||
    (mode === 'FOR_SALE' && item.price() > 0 && (!item.isEquipped(hero) || !item.cursed)) ||
    (mode === 'UPGRADEABLE' && item.isUpgradable()) ||
    (mode === 'UNIDENTIFED' && !item.isIdentified()) ||
    (mode === 'WEAPON' && (item instanceof late.MeleeWeapon || item instanceof late.Boomerang)) ||
    (mode === 'ARMOR' && item instanceof late.Armor) ||
    (mode === 'ENCHANTABLE' &&
      (item instanceof late.MeleeWeapon || item instanceof late.Boomerang || item instanceof late.Armor)) ||
    (mode === 'WAND' && item instanceof late.Wand) ||
    (mode === 'SEED' && item instanceof late.PlantSeed) ||
    mode === 'ALL'
  )
}

type ItemButtonType = new (wnd: WndBag, item: Item | null) => ItemSlot

let itemButtonClass: ItemButtonType | null = null

/** Upstream `WndBag.ItemButton`, one slot of the grid. */
function itemButton(wnd: WndBag, item: Item | null): ItemSlot {
  itemButtonClass ??= class extends ItemSlot {
    private static readonly NORMAL = 0xff4a4d44
    private static readonly EQUIPPED = 0xff63665b

    private static readonly NBARS = 3

    private wnd!: WndBag
    private slotItem!: Item | null
    private bg!: ColorBlock

    private durability?: ColorBlock[]

    constructor(wnd: WndBag, item: Item | null) {
      // Upstream passes the item to super; the item() override below needs the
      // window, which is only set after super() returns here.
      super(null)

      this.wnd = wnd
      this.slotItem = item
      this.item(item)
      if (item instanceof late.Gold) {
        this.bg.visible = false
      }

      this.width = this.height = WndBagSlot.SIZE
    }

    protected override createChildren(): void {
      this.bg = new ColorBlock(WndBagSlot.SIZE, WndBagSlot.SIZE, 0xff4a4d44)
      this.add(this.bg)

      super.createChildren()
    }

    protected override layout(): void {
      this.bg.x = this.x
      this.bg.y = this.y

      if (this.durability !== undefined) {
        for (let i = 0; i < this.durability.length; i++) {
          this.durability[i].x = this.x + 1 + i * 3
          this.durability[i].y = this.y + this.height - 3
        }
      }

      super.layout()
    }

    public override item(item: Item | null): void {
      super.item(item)

      // Called once from ItemSlot's constructor with null, before `wnd` exists.
      if (this.wnd === undefined) {
        return
      }

      if (item !== null) {
        const NORMAL = 0xff4a4d44
        const EQUIPPED = 0xff63665b
        const NBARS = 3
        const hero = Dungeon.hero as Hero

        this.bg.setTexture(TextureCache.createSolid(item.isEquipped(hero) ? EQUIPPED : NORMAL))
        if (item.cursed && item.cursedKnown) {
          this.bg.ra = +0.2
          this.bg.ga = -0.1
        } else if (!item.isIdentified()) {
          this.bg.ra = 0.1
          this.bg.ba = 0.1
        }

        const owner = WndBag.lastBagOpened?.owner ?? null
        if (owner !== null && owner.isAlive() && item.isUpgradable() && item.levelKnown) {
          this.durability = []
          const nBars = GameMath.gate(
            0,
            Math.round((NBARS * item.getDurability()) / item.maxDurability()),
            NBARS,
          )
          for (let i = 0; i < nBars; i++) {
            const bar = new ColorBlock(2, 2, 0xff00ee00)
            this.durability.push(bar)
            this.add(bar)
          }
          for (let i = nBars; i < NBARS; i++) {
            const bar = new ColorBlock(2, 2, 0xffcc0000)
            this.durability.push(bar)
            this.add(bar)
          }
        }

        if (item.getName() === '') {
          this.enable(false)
        } else {
          this.enable(selectable(this.wnd.mode, item, hero))
        }
      } else {
        this.bg.setColor(NORMAL_COLOR)
      }
    }

    protected override onTouchDown(): void {
      this.bg.brightness(1.5)
      Sample.INSTANCE.play(Assets.SND_CLICK, 0.7, 0.7, 1.2)
    }

    protected override onTouchUp(): void {
      this.bg.brightness(1.0)
    }

    protected override onClick(): void {
      const item = this.slotItem
      if (item === null) {
        return
      }
      const listener = this.wnd.listener
      if (listener !== null) {
        this.wnd.hide()
        listener.onSelect(item)
      } else {
        this.wnd.add(new WndItem(this.wnd, item))
      }
    }

    protected override onLongClick(): boolean {
      const item = this.slotItem
      if (item !== null && this.wnd.listener === null && item.defaultAction !== '') {
        this.wnd.hide()
        QuickSlot.primaryValue = item.stackable ? (item.constructor as NoArgType<Item>) : item
        QuickSlot.refresh()
        return true
      } else {
        return false
      }
    }
  }
  return new itemButtonClass(wnd, item)
}

const NORMAL_COLOR = 0xff4a4d44

/** The slot size, for the item button built above (static members of a class expression are awkward to reach). */
const WndBagSlot = { SIZE: 28 }

// Bag.execute reaches WndBag through `late`; see late.ts.
bindLate('WndBag', WndBag)
