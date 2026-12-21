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

import { Point } from '@/watabou/utils/Point'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Mob } from '@/pixeldungeon/actors/mobs/Mob'
import { Ankh } from '@/pixeldungeon/items/Ankh'
import { Generator } from '@/pixeldungeon/items/Generator'
import type { Item } from '@/pixeldungeon/items/Item'
import { Torch } from '@/pixeldungeon/items/Torch'
import { Weightstone } from '@/pixeldungeon/items/Weightstone'
import { LeatherArmor } from '@/pixeldungeon/items/armor/LeatherArmor'
import { MailArmor } from '@/pixeldungeon/items/armor/MailArmor'
import { PlateArmor } from '@/pixeldungeon/items/armor/PlateArmor'
import { ScaleArmor } from '@/pixeldungeon/items/armor/ScaleArmor'
import { ScrollHolder } from '@/pixeldungeon/items/bags/ScrollHolder'
import { SeedPouch } from '@/pixeldungeon/items/bags/SeedPouch'
import { WandHolster } from '@/pixeldungeon/items/bags/WandHolster'
import { OverpricedRation } from '@/pixeldungeon/items/food/OverpricedRation'
import { PotionOfHealing } from '@/pixeldungeon/items/potions/PotionOfHealing'
import { ScrollOfIdentify } from '@/pixeldungeon/items/scrolls/ScrollOfIdentify'
import { ScrollOfMagicMapping } from '@/pixeldungeon/items/scrolls/ScrollOfMagicMapping'
import { ScrollOfRemoveCurse } from '@/pixeldungeon/items/scrolls/ScrollOfRemoveCurse'
import { BattleAxe } from '@/pixeldungeon/items/weapon/melee/BattleAxe'
import { Glaive } from '@/pixeldungeon/items/weapon/melee/Glaive'
import { Longsword } from '@/pixeldungeon/items/weapon/melee/Longsword'
import { Mace } from '@/pixeldungeon/items/weapon/melee/Mace'
import { Quarterstaff } from '@/pixeldungeon/items/weapon/melee/Quarterstaff'
import { Spear } from '@/pixeldungeon/items/weapon/melee/Spear'
import { Sword } from '@/pixeldungeon/items/weapon/melee/Sword'
import { WarHammer } from '@/pixeldungeon/items/weapon/melee/WarHammer'
import { late } from '@/pixeldungeon/late'
import { Level } from '../Level'
import type { Room } from '../Room'
import { Terrain } from '../Terrain'
import { Painter } from './Painter'

/**
 * The shop: the wares laid out round the room's edge, starting opposite the
 * door and spreading both ways, with the keeper somewhere in the middle.
 */
export class ShopPainter extends Painter {
  // Upstream keeps the passage's size in statics shared with xy2p and p2xy.
  private static pasWidth = 0
  private static pasHeight = 0

  public static paint(level: Level, room: Room): void {
    Painter.fillRect(level, room, Terrain.WALL)
    Painter.fillInset(level, room, 1, Terrain.EMPTY_SP)

    ShopPainter.pasWidth = room.width() - 2
    ShopPainter.pasHeight = room.height() - 2
    const per = ShopPainter.pasWidth * 2 + ShopPainter.pasHeight * 2

    const range = ShopPainter.range()

    // Centred on the door's own place round the perimeter. Java's integer
    // division, so the halves round towards zero.
    let pos = ShopPainter.xy2p(room, room.entrance()) + Math.trunc((per - range.length) / 2)
    for (const item of range) {
      const xy = ShopPainter.p2xy(room, (pos + per) % per)
      let cell = xy.x + xy.y * Level.WIDTH

      if (level.heaps.get(cell) !== null) {
        do {
          cell = room.random()
        } while (level.heaps.get(cell) !== null)
      }

      level.drop(item, cell).type = 'FOR_SALE'

      pos++
    }

    ShopPainter.placeShopkeeper(level, room)

    for (const door of room.connected.values()) {
      door?.setType('REGULAR')
    }
  }

  /** What is for sale: each shop floor its own gear, then the same staples. */
  private static range(): Item[] {
    const items: Item[] = []

    switch (Dungeon.depth) {
      case 6:
        items.push((Random.Int(2) === 0 ? new Quarterstaff() : new Spear()).identify())
        items.push(new LeatherArmor().identify())
        items.push(new SeedPouch())
        items.push(new Weightstone())
        break

      case 11:
        items.push((Random.Int(2) === 0 ? new Sword() : new Mace()).identify())
        items.push(new MailArmor().identify())
        items.push(new ScrollHolder())
        items.push(new Weightstone())
        break

      case 16:
        items.push((Random.Int(2) === 0 ? new Longsword() : new BattleAxe()).identify())
        items.push(new ScaleArmor().identify())
        items.push(new WandHolster())
        items.push(new Weightstone())
        break

      case 21:
        switch (Random.Int(3)) {
          case 0:
            items.push(new Glaive().identify())
            break
          case 1:
            items.push(new WarHammer().identify())
            break
          case 2:
            items.push(new PlateArmor().identify())
            break
        }
        items.push(new Torch())
        items.push(new Torch())
        break
    }

    items.push(new PotionOfHealing())
    for (let i = 0; i < 3; i++) {
      items.push(Generator.random('POTION'))
    }

    items.push(new ScrollOfIdentify())
    items.push(new ScrollOfRemoveCurse())
    items.push(new ScrollOfMagicMapping())
    items.push(Generator.random('SCROLL'))

    items.push(new OverpricedRation())
    items.push(new OverpricedRation())

    items.push(new Ankh())

    Random.shuffle(items)
    return items
  }

  /**
   * The imp keeps the last shop, standing in a pool. Unlike the other
   * painters that place an npc, upstream does not call Actor.occupyCell here;
   * kept as it is.
   */
  private static placeShopkeeper(level: Level, room: Room): void {
    let pos: number
    do {
      pos = room.random()
    } while (level.heaps.get(pos) !== null)

    // The keepers come through `late`: they are npcs, which reach the levels.
    const lastShop = level instanceof late.LastShopLevel
    const shopkeeper: Mob = lastShop ? new late.ImpShopkeeper() : new late.Shopkeeper()
    shopkeeper.pos = pos
    level.mobs.add(shopkeeper)

    if (lastShop) {
      for (const n of Level.NEIGHBOURS9) {
        const p = shopkeeper.pos + n
        if (level.map[p] === Terrain.EMPTY_SP) {
          level.map[p] = Terrain.WATER
        }
      }
    }
  }

  /** A cell on the room's inner ring, as a distance round it clockwise. */
  private static xy2p(room: Room, xy: Point): number {
    if (xy.y === room.top) {
      return xy.x - room.left - 1
    } else if (xy.x === room.right) {
      return xy.y - room.top - 1 + ShopPainter.pasWidth
    } else if (xy.y === room.bottom) {
      return room.right - xy.x - 1 + ShopPainter.pasWidth + ShopPainter.pasHeight
    } else {
      // The left wall: upstream leaves the condition as a comment.
      if (xy.y === room.top + 1) {
        return 0
      } else {
        return room.bottom - xy.y - 1 + ShopPainter.pasWidth * 2 + ShopPainter.pasHeight
      }
    }
  }

  /** The inverse: a distance round the inner ring, as its cell. */
  private static p2xy(room: Room, p: number): Point {
    const w = ShopPainter.pasWidth
    const h = ShopPainter.pasHeight
    if (p < w) {
      return new Point(room.left + 1 + p, room.top + 1)
    } else if (p < w + h) {
      return new Point(room.right - 1, room.top + 1 + (p - w))
    } else if (p < w * 2 + h) {
      return new Point(room.right - 1 - (p - (w + h)), room.bottom - 1)
    } else {
      return new Point(room.left + 1, room.bottom - 1 - (p - (w * 2 + h)))
    }
  }
}
