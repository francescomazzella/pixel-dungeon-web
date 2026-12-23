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

import { bindLate, late } from '@/pixeldungeon/late'
import { Game } from '@/watabou/noosa/Game'
import { Image } from '@/watabou/noosa/Image'
import { Button } from '@/watabou/noosa/ui/Button'
import { Component } from '@/watabou/noosa/ui/Component'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { DungeonTilemap } from '@/pixeldungeon/DungeonTilemap'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { Item } from '@/pixeldungeon/items/Item'
import { Level } from '@/pixeldungeon/levels/Level'
import type { CellSelectorListener } from '@/pixeldungeon/scenes/CellSelector'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { ItemSprite } from '@/pixeldungeon/sprites/ItemSprite'
import { GoldIndicator } from './GoldIndicator'
import { QuickSlot } from './QuickSlot'
import type { Mob } from '@/pixeldungeon/actors/mobs/Mob'
import { WndBag } from '@/pixeldungeon/windows/WndBag'
import { WndHero } from '@/pixeldungeon/windows/WndHero'
import { WndCatalogus } from '@/pixeldungeon/windows/WndCatalogus'
import { WndInfoCell } from '@/pixeldungeon/windows/WndInfoCell'
import { WndInfoItem } from '@/pixeldungeon/windows/WndInfoItem'
import { WndInfoMob } from '@/pixeldungeon/windows/WndInfoMob'
import { WndInfoPlant } from '@/pixeldungeon/windows/WndInfoPlant'
import { WndMessage } from '@/pixeldungeon/windows/WndMessage'

/**
 * The bar along the bottom: wait, search, examine, backpack and the quickslots.
 *
 * PARTIAL PORT — vertical slice: the catalogue, the trade window and plant info
 * need packages that are not ported yet.
 */
export class Toolbar extends Component {
  private btnWait!: Tool
  private btnSearch!: Tool
  private btnInfo!: Tool
  private btnInventory!: Tool
  private btnQuick1!: QuickslotTool
  private btnQuick2!: QuickslotTool

  private pickedUp!: PickedUpItem

  private lastEnabled = true

  private static instance: Toolbar | null = null

  constructor() {
    super()

    Toolbar.instance = this

    this.height = this.btnInventory.getHeight()
  }

  protected override createChildren(): void {
    this.add((this.btnWait = new WaitTool()))
    this.add((this.btnSearch = new SearchTool()))
    this.add((this.btnInfo = new InfoTool()))
    this.add((this.btnInventory = new InventoryTool()))

    this.add((this.btnQuick1 = new QuickslotTool(83, 7, 22, 25, true)))
    this.add((this.btnQuick2 = new QuickslotTool(83, 7, 22, 25, false)))
    this.btnQuick2.visible = QuickSlot.secondaryValue !== null

    this.add((this.pickedUp = new PickedUpItem()))
  }

  protected override layout(): void {
    this.btnWait.setPos(this.x, this.y)
    this.btnSearch.setPos(this.btnWait.right(), this.y)
    this.btnInfo.setPos(this.btnSearch.right(), this.y)
    this.btnQuick1.setPos(this.width - this.btnQuick1.getWidth(), this.y)
    if (this.btnQuick2.visible) {
      this.btnQuick2.setPos(this.btnQuick1.left() - this.btnQuick2.getWidth(), this.y)
      this.btnInventory.setPos(this.btnQuick2.left() - this.btnInventory.getWidth(), this.y)
    } else {
      this.btnInventory.setPos(this.btnQuick1.left() - this.btnInventory.getWidth(), this.y)
    }
  }

  public override update(): void {
    super.update()

    const hero = Dungeon.hero as Hero
    if (this.lastEnabled !== hero.ready) {
      this.lastEnabled = hero.ready

      for (let i = 0; i < this.length; i++) {
        const tool = this.members[i]
        if (tool instanceof Tool) {
          tool.enable(this.lastEnabled)
        }
      }
    }

    if (!hero.isAlive()) {
      this.btnInventory.enable(true)
    }
  }

  public pickup(item: Item): void {
    this.pickedUp.reset(item, this.btnInventory.centerX(), this.btnInventory.centerY())
  }

  /** Upstream `secondQuickslot()` and `secondQuickslot( boolean )`. */
  public static secondQuickslot(): boolean {
    return Toolbar.instance?.btnQuick2.visible ?? false
  }

  public static setSecondQuickslot(value: boolean): void {
    const instance = Toolbar.instance
    if (instance === null) {
      return
    }
    instance.btnQuick2.visible = instance.btnQuick2.active = value
    instance.layout()
  }

  /** Upstream's `informer`: what the examine tool reports for a tapped cell. */
  private static readonly informer: CellSelectorListener = {
    onSelect(cell: number | null): void {
      if (cell === null) {
        return
      }

      if (cell < 0 || cell > Level.LENGTH || (!Dungeon.level.visited[cell] && !Dungeon.level.mapped[cell])) {
        GameScene.show(new WndMessage("You don't know what is there."))
        return
      }

      if (!Dungeon.visible[cell]) {
        GameScene.show(new WndInfoCell(cell))
        return
      }

      if (cell === (Dungeon.hero as Hero).pos) {
        GameScene.show(new WndHero())
        return
      }

      const mob = Actor.findChar(cell) as Mob | null
      if (mob !== null) {
        GameScene.show(new WndInfoMob(mob))
        return
      }

      const heap = Dungeon.level.heaps.get(cell)
      if (heap !== null && heap.type !== 'HIDDEN') {
        if (heap.type === 'FOR_SALE' && heap.size() === 1 && (heap.peek() as Item).price() > 0) {
          GameScene.show(new late.WndTradeItem(heap, false))
        } else {
          GameScene.show(new WndInfoItem(heap))
        }
        return
      }

      const plant = Dungeon.level.plants.get(cell)
      if (plant !== null) {
        GameScene.show(new WndInfoPlant(plant))
        return
      }

      GameScene.show(new WndInfoCell(cell))
    },

    prompt(): string {
      return 'Select a cell to examine'
    },
  }

  public static selectCellToExamine(): void {
    GameScene.selectCell(Toolbar.informer)
  }
}

class Tool extends Button {
  private static readonly BGCOLOR = 0x7b8073

  protected base!: Image

  constructor(x: number, y: number, width: number, height: number) {
    super()

    this.base.frameRegion(x, y, width, height)

    this.width = width
    this.height = height
  }

  protected override createChildren(): void {
    super.createChildren()

    this.base = new Image(Assets.TOOLBAR)
    this.add(this.base)
  }

  protected override layout(): void {
    super.layout()

    this.base.x = this.x
    this.base.y = this.y
  }

  protected override onTouchDown(): void {
    this.base.brightness(1.4)
  }

  protected override onTouchUp(): void {
    if (this.active) {
      this.base.resetColor()
    } else {
      this.base.tintColor(Tool.BGCOLOR, 0.7)
    }
  }

  public enable(value: boolean): void {
    if (value !== this.active) {
      if (value) {
        this.base.resetColor()
      } else {
        this.base.tintColor(Tool.BGCOLOR, 0.7)
      }
      this.active = value
    }
  }
}

// Upstream's four anonymous Tool subclasses, named.

class WaitTool extends Tool {
  constructor() {
    super(0, 7, 20, 25)
  }

  protected override onClick(): void {
    ;(Dungeon.hero as Hero).rest(false)
  }

  protected override onLongClick(): boolean {
    ;(Dungeon.hero as Hero).rest(true)
    return true
  }
}

class SearchTool extends Tool {
  constructor() {
    super(20, 7, 20, 25)
  }

  protected override onClick(): void {
    ;(Dungeon.hero as Hero).search(true)
  }
}

class InfoTool extends Tool {
  constructor() {
    super(40, 7, 21, 25)
  }

  protected override onClick(): void {
    Toolbar.selectCellToExamine()
  }
}

class InventoryTool extends Tool {
  private gold!: GoldIndicator

  constructor() {
    super(60, 7, 23, 25)
  }

  protected override onClick(): void {
    GameScene.show(new WndBag((Dungeon.hero as Hero).belongings.backpack, null, 'ALL', null))
  }

  protected override onLongClick(): boolean {
    GameScene.show(new WndCatalogus())
    return true
  }

  protected override createChildren(): void {
    super.createChildren()
    this.gold = new GoldIndicator()
    this.add(this.gold)
  }

  protected override layout(): void {
    super.layout()
    this.gold.fill(this)
  }
}

class QuickslotTool extends Tool {
  private slot!: QuickSlot

  constructor(x: number, y: number, width: number, height: number, primary: boolean) {
    super(x, y, width, height)
    if (primary) {
      this.slot.primary()
    } else {
      this.slot.secondary()
    }
  }

  protected override createChildren(): void {
    super.createChildren()

    this.slot = new QuickSlot()
    this.add(this.slot)
  }

  protected override layout(): void {
    super.layout()
    this.slot.setRect(this.x + 1, this.y + 2, this.width - 2, this.height - 2)
  }

  public override enable(value: boolean): void {
    this.slot.enable(value)
    super.enable(value)
  }
}

/** The item that flies up into the backpack button when something is picked up. */
class PickedUpItem extends ItemSprite {
  /**
   * A getter, not a static initializer: Toolbar loads inside the GameScene cycle,
   * where DungeonTilemap may not have finished evaluating yet (PORTING.md,
   * "Static initialisers inside the import cycle").
   */
  private static get DISTANCE(): number {
    return DungeonTilemap.SIZE
  }
  private static readonly DURATION = 0.2

  private dstX = 0
  private dstY = 0
  private left = 0

  constructor() {
    super()

    this.originToCenter()

    this.active = this.visible = false
  }

  public reset(item: Item, dstX: number, dstY: number): void {
    this.view(item.getImage(), item.glowing())

    this.active = this.visible = true

    this.dstX = dstX - ItemSprite.SIZE / 2
    this.dstY = dstY - ItemSprite.SIZE / 2
    this.left = PickedUpItem.DURATION

    this.x = this.dstX - PickedUpItem.DISTANCE
    this.y = this.dstY - PickedUpItem.DISTANCE
    this.setAlpha(1)
  }

  public override update(): void {
    super.update()

    if ((this.left -= Game.elapsed) <= 0) {
      this.visible = this.active = false
    } else {
      const p = this.left / PickedUpItem.DURATION
      this.scale.setBoth(Math.sqrt(p))
      const offset = PickedUpItem.DISTANCE * p
      this.x = this.dstX - offset
      this.y = this.dstY - offset
    }
  }
}

bindLate('Toolbar', Toolbar)
