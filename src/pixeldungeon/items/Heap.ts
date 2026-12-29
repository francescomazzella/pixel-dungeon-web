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

import { idiv } from '@/java/lang'
import { skipped } from '@/java/notPorted'
import { registerClass } from '@/java/registry'
import { AlphaTweener } from '@/watabou/noosa/tweeners/AlphaTweener'
import type { Bundlable, Bundle } from '@/watabou/utils/Bundle'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { late, optionalLate } from '@/pixeldungeon/late'
import { Random } from '@/watabou/utils/Random'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { CellEmitter } from '@/pixeldungeon/effects/CellEmitter'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { ElmoParticle } from '@/pixeldungeon/effects/particles/ElmoParticle'
import { FlameParticle } from '@/pixeldungeon/effects/particles/FlameParticle'
import { ShadowParticle } from '@/pixeldungeon/effects/particles/ShadowParticle'
import type { Glowing } from '@/pixeldungeon/sprites/ItemSprite'
import type { ItemSprite } from '@/pixeldungeon/sprites/ItemSprite'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { GLog } from '@/pixeldungeon/utils/GLog'
import type { Item } from './Item'
import { text } from '@/pixeldungeon/content/Strings'

/** Upstream `Heap.Type`. */
export type HeapType =
  'HEAP' | 'FOR_SALE' | 'CHEST' | 'LOCKED_CHEST' | 'CRYSTAL_CHEST' | 'TOMB' | 'SKELETON' | 'MIMIC' | 'HIDDEN'

/**
 * The items lying on one cell.
 *
 * Dropped, picked up and opened; it burns (scrolls, meat, dewdrops), freezes
 * (meat, potions), and transmutes in the alchemy pot.
 */
export class Heap implements Bundlable {
  private static get TXT_MIMIC(): string {
    return text('items.Heap.TXT_MIMIC')
  }

  private static readonly FADE_TIME = 0.6

  private static readonly SEEDS_TO_POTION = 3

  public type: HeapType = 'HEAP'

  public pos = 0

  public sprite: ItemSprite | null = null

  public items: Item[] = []

  public image(): number {
    switch (this.type) {
      case 'HEAP':
      case 'FOR_SALE':
        return this.size() > 0 ? this.items[0].getImage() : 0
      case 'CHEST':
      case 'MIMIC':
        return ItemSpriteSheet.CHEST
      case 'LOCKED_CHEST':
        return ItemSpriteSheet.LOCKED_CHEST
      case 'CRYSTAL_CHEST':
        return ItemSpriteSheet.CRYSTAL_CHEST
      case 'TOMB':
        return ItemSpriteSheet.TOMB
      case 'SKELETON':
        return ItemSpriteSheet.BONES
      case 'HIDDEN':
        return ItemSpriteSheet.HIDDEN
      default:
        return 0
    }
  }

  public glowing(): Glowing | null {
    return (this.type === 'HEAP' || this.type === 'FOR_SALE') && this.items.length > 0
      ? this.items[0].glowing()
      : null
  }

  public open(hero: Hero): void {
    switch (this.type) {
      case 'MIMIC':
        // Both classes come through `late`; see late.ts.
        if (late.Mimic.spawnAt(this.pos, this.items) !== null) {
          GLog.n(Heap.TXT_MIMIC)
          this.destroy()
        } else {
          this.type = 'CHEST'
        }
        break
      case 'TOMB':
        late.Wraith.spawnAround(hero.pos)
        break
      case 'SKELETON':
        CellEmitter.center(this.pos)?.start(Speck.factory(Speck.RATTLE), 0.1, 3)
        for (const item of this.items) {
          if (item.cursed) {
            if (late.Wraith.spawnAt(this.pos) === null) {
              hero.sprite?.emitter()?.burst(ShadowParticle.CURSE, 6)
              hero.damage(idiv(hero.HP, 2), this)
            }
            Sample.INSTANCE.play(Assets.SND_CURSED)
            break
          }
        }
        break
      case 'HIDDEN':
        if (this.sprite !== null) {
          this.sprite.setAlpha(0)
          this.sprite.parent?.add(new AlphaTweener(this.sprite, 1, Heap.FADE_TIME))
        }
        break
      default:
        break
    }

    if ((this.type as HeapType) !== 'MIMIC') {
      this.type = 'HEAP'
      this.sprite?.link()
      this.sprite?.drop()
    }
  }

  public size(): number {
    return this.items.length
  }

  public pickUp(): Item {
    const item = this.items.shift() as Item
    if (this.items.length === 0) {
      this.destroy()
    } else if (this.sprite !== null) {
      this.sprite.view(this.image(), this.glowing())
    }

    return item
  }

  public peek(): Item | null {
    return this.items.length > 0 ? this.items[0] : null
  }

  public drop(item: Item): void {
    if (item.stackable) {
      const c = item.constructor
      for (const i of this.items) {
        if (i.constructor === c) {
          i.setQuantity(i.getQuantity() + item.getQuantity())
          item = i
          break
        }
      }
      const index = this.items.indexOf(item)
      if (index !== -1) {
        this.items.splice(index, 1)
      }
    }

    // A dewdrop goes to the bottom of the heap, so it is picked up last --
    // the hero takes the real loot first. Reached through `late`, like Scroll.
    const dewdrop = optionalLate('Dewdrop')
    if (dewdrop !== null && item instanceof dewdrop) {
      this.items.push(item)
    } else {
      this.items.unshift(item)
    }

    if (this.sprite !== null) {
      this.sprite.view(this.image(), this.glowing())
    }
  }

  public replace(a: Item, b: Item): void {
    const index = this.items.indexOf(a)
    if (index !== -1) {
      this.items.splice(index, 1, b)
    }
  }

  public burn(): void {
    if (this.type === 'MIMIC') {
      // A burning mimic wakes alight, and the heap it was pretending to be
      // goes with it.
      const m = late.Mimic.spawnAt(this.pos, this.items)
      if (m !== null) {
        late.Buff.affect(m, late.Burning)?.reignite(m)
        m.sprite?.emitter()?.burst(FlameParticle.FACTORY, 5)
        this.destroy()
      }
    }
    if (this.type !== 'HEAP') {
      return
    }

    let burnt = false
    let evaporated = false

    // Scroll comes through `late`: Level imports Heap, and Scroll imports a
    // buff, so a direct import would close Actor -> Dungeon -> Level -> Heap
    // -> Scroll -> Blindness -> Buff -> Actor. No scroll module, no scrolls.
    const scroll = optionalLate('Scroll')
    for (const item of [...this.items]) {
      if (scroll !== null && item instanceof scroll) {
        this.items.splice(this.items.indexOf(item), 1)
        burnt = true
      }
    }
    // The meats come through `late` too, for the same reason.
    const meat = optionalLate('MysteryMeat')
    for (const item of [...this.items]) {
      if (meat !== null && item instanceof meat) {
        this.replace(item, late.ChargrilledMeat.cook(item))
        burnt = true
      }
    }
    // Dew boils off rather than burning.
    const dew = optionalLate('Dewdrop')
    for (const item of [...this.items]) {
      if (dew !== null && item instanceof dew) {
        this.items.splice(this.items.indexOf(item), 1)
        evaporated = true
      }
    }

    if (burnt || evaporated) {
      if (Dungeon.visible[this.pos]) {
        if (burnt) {
          Heap.burnFX(this.pos)
        } else {
          Heap.evaporateFX(this.pos)
        }
      }

      if (this.isEmpty()) {
        this.destroy()
      } else if (this.sprite !== null) {
        this.sprite.view(this.image(), this.glowing())
      }
    }
  }

  public freeze(): void {
    if (this.type === 'MIMIC') {
      const m = late.Mimic.spawnAt(this.pos, this.items)
      if (m !== null) {
        late.Buff.prolong(m, late.Frost, late.Frost.duration(m) * Random.FloatRange(1.0, 1.5))
        this.destroy()
      }
    }
    if (this.type !== 'HEAP') {
      return
    }

    let frozen = false
    const meat = optionalLate('MysteryMeat')
    for (const item of [...this.items]) {
      if (meat !== null && item instanceof meat) {
        this.replace(item, late.FrozenCarpaccio.cook(item))
        frozen = true
      }
    }

    if (frozen) {
      if (this.isEmpty()) {
        this.destroy()
      } else if (this.sprite !== null) {
        this.sprite.view(this.image(), this.glowing())
      }
    }
  }

  public static burnFX(pos: number): void {
    CellEmitter.get(pos)?.burst(ElmoParticle.FACTORY, 6)
    Sample.INSTANCE.play(Assets.SND_BURNING)
  }

  public static evaporateFX(pos: number): void {
    CellEmitter.get(pos)?.burst(Speck.factory(Speck.STEAM), 5)
  }

  /**
   * The alchemy pot's work: a heap of three or more seeds, and nothing else,
   * becomes a potion -- usually the one the seeds were weighted towards, now
   * and then any potion at all. Anything less, or anything mixed in, and the
   * pot does nothing.
   */
  public transmute(): Item | null {
    CellEmitter.get(this.pos)?.burst(Speck.factory(Speck.BUBBLE), 3)
    late.Splash.atCell(this.pos, 0xffffff, 3)

    const chances: number[] = new Array<number>(this.items.length).fill(0)
    let count = 0

    let index = 0
    for (const item of this.items) {
      if (item instanceof late.PlantSeed) {
        count += item.getQuantity()
        chances[index++] = item.getQuantity()
      } else {
        count = 0
        break
      }
    }

    if (count < Heap.SEEDS_TO_POTION) {
      return null
    }

    CellEmitter.get(this.pos)?.burst(Speck.factory(Speck.WOOL), 6)
    Sample.INSTANCE.play(Assets.SND_PUFF)

    if (Random.Int(count) === 0) {
      CellEmitter.center(this.pos)?.burst(Speck.factory(Speck.EVOKE), 3)

      this.destroy()

      late.Statistics.potionsCooked++
      late.Badges.validatePotionsCooked()

      return late.Generator.random('POTION')
    }

    // Which seed sets the potion is weighted by how many of each there are.
    const proto = this.items[Random.chances(chances)] as InstanceType<typeof late.PlantSeed>
    const itemClass = proto.alchemyClass

    this.destroy()

    late.Statistics.potionsCooked++
    late.Badges.validatePotionsCooked()

    return itemClass === null ? late.Generator.random('POTION') : new (itemClass as new () => Item)()
  }

  public isEmpty(): boolean {
    return this.items.length === 0
  }

  public destroy(): void {
    Dungeon.level.heaps.remove(this.pos)
    this.sprite?.kill()
    // Upstream nulls `items` out; emptying it keeps `isEmpty()` true either way.
    this.items.length = 0
  }

  private static readonly POS = 'pos'
  private static readonly TYPE = 'type'
  private static readonly ITEMS = 'items'

  public restoreFromBundle(bundle: Bundle): void {
    this.pos = bundle.getInt(Heap.POS)
    this.type = bundle.getString(Heap.TYPE) as HeapType
    this.items = bundle.getCollection(Heap.ITEMS) as Item[]
  }

  public storeInBundle(bundle: Bundle): void {
    bundle.put(Heap.POS, this.pos)
    bundle.put(Heap.TYPE, this.type)
    bundle.put(Heap.ITEMS, this.items)
  }
}

registerClass('com.watabou.pixeldungeon.items.Heap', Heap)
