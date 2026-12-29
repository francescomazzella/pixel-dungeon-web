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
import type { NoArgType } from '@/java/lang'
import { skipped } from '@/java/notPorted'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Blindness } from '@/pixeldungeon/actors/buffs/Blindness'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Item } from '@/pixeldungeon/items/Item'
import { ItemStatusHandler } from '@/pixeldungeon/items/ItemStatusHandler'
import { bindLate, late } from '@/pixeldungeon/late'
import type { HeroSprite } from '@/pixeldungeon/sprites/HeroSprite'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { registerType } from '@/java/registry'
import { text } from '@/pixeldungeon/content/Strings'

/**
 * A scroll, known by its rune until it is identified.
 *
 * Upstream keeps the list of kinds as a static array of its own subclasses;
 * here it lives in `ScrollKinds`, reached through `late`, for the same reason
 * Potion's does (PORTING.md, "A base class must not import its subclass").
 */
export abstract class Scroll extends Item {
  private static get TXT_BLINDED(): string {
    return text('items.scrolls.Scroll.TXT_BLINDED')
  }

  public static readonly AC_READ = 'READ'

  protected static readonly TIME_TO_READ = 1

  private static readonly runes = [
    'KAUNAN',
    'SOWILO',
    'LAGUZ',
    'YNGVI',
    'GYFU',
    'RAIDO',
    'ISAZ',
    'MANNAZ',
    'NAUDIZ',
    'BERKANAN',
    'ODAL',
    'TIWAZ',
  ]
  private static readonly images = [
    ItemSpriteSheet.SCROLL_KAUNAN,
    ItemSpriteSheet.SCROLL_SOWILO,
    ItemSpriteSheet.SCROLL_LAGUZ,
    ItemSpriteSheet.SCROLL_YNGVI,
    ItemSpriteSheet.SCROLL_GYFU,
    ItemSpriteSheet.SCROLL_RAIDO,
    ItemSpriteSheet.SCROLL_ISAZ,
    ItemSpriteSheet.SCROLL_MANNAZ,
    ItemSpriteSheet.SCROLL_NAUDIZ,
    ItemSpriteSheet.SCROLL_BERKANAN,
    ItemSpriteSheet.SCROLL_ODAL,
    ItemSpriteSheet.SCROLL_TIWAZ,
  ]

  private static handler: ItemStatusHandler<Scroll> | null = null

  private rune: string

  public static initLabels(): void {
    Scroll.handler = new ItemStatusHandler<Scroll>(late.ScrollKinds.all(), Scroll.runes, Scroll.images)
  }

  public static save(bundle: Bundle): void {
    Scroll.statusHandler().save(bundle)
  }

  public static restore(bundle: Bundle): void {
    Scroll.handler = new ItemStatusHandler<Scroll>(
      late.ScrollKinds.all(),
      Scroll.runes,
      Scroll.images,
      bundle,
    )
  }

  /** Dungeon.init calls initLabels(); this lazy start covers a test or tool that skips it. */
  private static statusHandler(): ItemStatusHandler<Scroll> {
    if (Scroll.handler === null) {
      Scroll.initLabels()
    }
    return Scroll.handler as ItemStatusHandler<Scroll>
  }

  constructor() {
    super()
    this.useDef('items.scrolls.Scroll')

    this.defaultAction = Scroll.AC_READ

    const handler = Scroll.statusHandler()
    this.image = handler.image(this)
    this.rune = handler.label(this)
  }

  public override actions(hero: Hero): string[] {
    const actions = super.actions(hero)
    actions.push(Scroll.AC_READ)
    return actions
  }

  public override execute(hero: Hero, action: string = this.defaultAction): void {
    if (action === Scroll.AC_READ) {
      if (hero.buff(Blindness) !== null) {
        GLog.w(Scroll.TXT_BLINDED)
      } else {
        Item.curUser = hero
        Item.curItem = this.detach(hero.belongings.backpack)
        this.doRead()
      }
    } else {
      super.execute(hero, action)
    }
  }

  protected abstract doRead(): void

  public readAnimation(): void {
    const user = Item.curUser as Hero
    user.spend(Scroll.TIME_TO_READ)
    user.busy()
    ;(user.sprite as HeroSprite | null)?.read()
  }

  public isKnown(): boolean {
    return Scroll.statusHandler().isKnown(this)
  }

  public setKnown(): void {
    if (!this.isKnown()) {
      Scroll.statusHandler().know(this)
    }

    Badges.validateAllScrollsIdentified()
  }

  public override identify(): Item {
    this.setKnown()
    return super.identify()
  }

  public override getName(): string {
    return this.isKnown() ? this.name : 'scroll "' + this.rune + '"'
  }

  public override info(): string {
    return this.isKnown()
      ? this.desc()
      : 'This parchment is covered with indecipherable writing, and bears a title ' +
          'of rune ' +
          this.rune +
          '. Who knows what it will do when read aloud?'
  }

  public override isUpgradable(): boolean {
    return false
  }

  public override isIdentified(): boolean {
    return this.isKnown()
  }

  public static getKnown(): Set<NoArgType<Scroll>> {
    return Scroll.statusHandler().known()
  }

  public static getUnknown(): Set<NoArgType<Scroll>> {
    return Scroll.statusHandler().unknown()
  }

  public static allKnown(): boolean {
    return Scroll.statusHandler().known().size === late.ScrollKinds.all().length
  }
}

// Heap asks about scrolls through `late`; see late.ts.
bindLate('Scroll', Scroll)

// Named in content data (a loot category's parent).
registerType('com.watabou.pixeldungeon.items.scrolls.Scroll', Scroll)
