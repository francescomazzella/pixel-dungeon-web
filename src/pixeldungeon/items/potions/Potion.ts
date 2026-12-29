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

import { Splash } from '@/pixeldungeon/effects/Splash'
import { ItemSprite } from '@/pixeldungeon/sprites/ItemSprite'
import { Badges } from '@/pixeldungeon/Badges'
import type { NoArgType } from '@/java/lang'
import { skipped } from '@/java/notPorted'
import { Game } from '@/watabou/noosa/Game'
import { Sample } from '@/watabou/noosa/audio/Sample'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Item } from '@/pixeldungeon/items/Item'
import { ItemStatusHandler } from '@/pixeldungeon/items/ItemStatusHandler'
import { bindLate, late } from '@/pixeldungeon/late'
import { Level } from '@/pixeldungeon/levels/Level'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { WndOptions } from '@/pixeldungeon/windows/WndOptions'
import { registerType } from '@/java/registry'
import { text } from '@/pixeldungeon/content/Strings'

/**
 * A potion, worn as a colour until it is identified.
 *
 * Upstream decides the confirmation prompts with `instanceof` against its own
 * subclasses, and keeps the list of kinds as a static array of them. Both would
 * make the base class import its subclasses (PORTING.md, "A base class must not
 * import its subclass"), so the prompts ask `isHarmful()`/`isBeneficial()`,
 * which subclasses override, and the list lives in `PotionKinds`, reached
 * through `late`.
 */
export class Potion extends Item {
  public static readonly AC_DRINK = 'DRINK'

  private static get TXT_HARMFUL(): string {
    return text('items.potions.Potion.TXT_HARMFUL')
  }

  private static get TXT_BENEFICIAL(): string {
    return text('items.potions.Potion.TXT_BENEFICIAL')
  }

  private static get TXT_YES(): string {
    return text('items.potions.Potion.TXT_YES')
  }

  private static get TXT_NO(): string {
    return text('items.potions.Potion.TXT_NO')
  }

  private static get TXT_R_U_SURE_DRINK(): string {
    return text('items.potions.Potion.TXT_R_U_SURE_DRINK')
  }

  private static get TXT_R_U_SURE_THROW(): string {
    return text('items.potions.Potion.TXT_R_U_SURE_THROW')
  }

  private static readonly TIME_TO_DRINK = 1

  public static readonly colors = [
    'turquoise',
    'crimson',
    'azure',
    'jade',
    'golden',
    'magenta',
    'charcoal',
    'ivory',
    'amber',
    'bistre',
    'indigo',
    'silver',
  ]

  public static readonly images = [
    ItemSpriteSheet.POTION_TURQUOISE,
    ItemSpriteSheet.POTION_CRIMSON,
    ItemSpriteSheet.POTION_AZURE,
    ItemSpriteSheet.POTION_JADE,
    ItemSpriteSheet.POTION_GOLDEN,
    ItemSpriteSheet.POTION_MAGENTA,
    ItemSpriteSheet.POTION_CHARCOAL,
    ItemSpriteSheet.POTION_IVORY,
    ItemSpriteSheet.POTION_AMBER,
    ItemSpriteSheet.POTION_BISTRE,
    ItemSpriteSheet.POTION_INDIGO,
    ItemSpriteSheet.POTION_SILVER,
  ]

  private static handler: ItemStatusHandler<Potion> | null = null

  private colorName: string

  public static initColors(): void {
    Potion.handler = new ItemStatusHandler<Potion>(late.PotionKinds.all(), Potion.colors, Potion.images)
  }

  public static save(bundle: Bundle): void {
    Potion.statusHandler().save(bundle)
  }

  public static restore(bundle: Bundle): void {
    Potion.handler = new ItemStatusHandler<Potion>(
      late.PotionKinds.all(),
      Potion.colors,
      Potion.images,
      bundle,
    )
  }

  /** Dungeon.init calls initColors(); this lazy start covers a test or tool that skips it. */
  private static statusHandler(): ItemStatusHandler<Potion> {
    if (Potion.handler === null) {
      Potion.initColors()
    }
    return Potion.handler as ItemStatusHandler<Potion>
  }

  constructor() {
    super()
    this.useDef('items.potions.Potion')

    this.defaultAction = Potion.AC_DRINK

    const handler = Potion.statusHandler()
    this.image = handler.image(this)
    this.colorName = handler.label(this)
  }

  public override actions(hero: Hero): string[] {
    const actions = super.actions(hero)
    actions.push(Potion.AC_DRINK)
    return actions
  }

  public override execute(hero: Hero, action: string = this.defaultAction): void {
    if (action === Potion.AC_DRINK) {
      if (this.isKnown() && this.isHarmful()) {
        const potion = this
        GameScene.show(
          new (class extends WndOptions {
            protected override onSelect(index: number): void {
              if (index === 0) {
                potion.drink(hero)
              }
            }
          })(Potion.TXT_HARMFUL, Potion.TXT_R_U_SURE_DRINK, Potion.TXT_YES, Potion.TXT_NO),
        )
      } else {
        this.drink(hero)
      }
    } else {
      super.execute(hero, action)
    }
  }

  public override doThrow(hero: Hero): void {
    if (this.isKnown() && this.isBeneficial()) {
      const potion = this
      GameScene.show(
        new (class extends WndOptions {
          protected override onSelect(index: number): void {
            if (index === 0) {
              Item.prototype.doThrow.call(potion, hero)
            }
          }
        })(Potion.TXT_BENEFICIAL, Potion.TXT_R_U_SURE_THROW, Potion.TXT_YES, Potion.TXT_NO),
      )
    } else {
      super.doThrow(hero)
    }
  }

  /** Upstream asks `instanceof` for the three gas and flame potions. */
  protected isHarmful(): boolean {
    return false
  }

  /** Upstream asks `instanceof` for the seven potions worth drinking. */
  protected isBeneficial(): boolean {
    return false
  }

  protected drink(hero: Hero): void {
    this.detach(hero.belongings.backpack)

    hero.spend(Potion.TIME_TO_DRINK)
    hero.busy()
    this.onThrow(hero.pos)

    Sample.INSTANCE.play(Assets.SND_DRINK)

    hero.sprite?.operate(hero.pos)
  }

  protected override onThrow(cell: number): void {
    const hero = Dungeon.hero as Hero
    if (hero.pos === cell) {
      this.apply(hero)
    } else if (Dungeon.level.map[cell] === Terrain.WELL || Level.pit[cell]) {
      super.onThrow(cell)
    } else {
      this.shatter(cell)
    }
  }

  protected apply(hero: Hero): void {
    this.shatter(hero.pos)
  }

  public shatter(cell: number): void {
    if (Dungeon.visible[cell]) {
      GLog.i('The flask shatters and ' + this.color() + ' liquid splashes harmlessly')
      Sample.INSTANCE.play(Assets.SND_SHATTER)
      this.splash(cell)
    }
  }

  public isKnown(): boolean {
    return Potion.statusHandler().isKnown(this)
  }

  public setKnown(): void {
    if (!this.isKnown()) {
      Potion.statusHandler().know(this)
    }

    Badges.validateAllPotionsIdentified()
  }

  public override identify(): Item {
    this.setKnown()
    return this
  }

  protected color(): string {
    return this.colorName
  }

  public override getName(): string {
    return this.isKnown() ? this.name : this.colorName + ' potion'
  }

  public override info(): string {
    return this.isKnown()
      ? this.desc()
      : 'This flask contains a swirling ' +
          this.colorName +
          ' liquid. Who knows what it will do when drunk or thrown?'
  }

  public override isIdentified(): boolean {
    return this.isKnown()
  }

  public override isUpgradable(): boolean {
    return false
  }

  public static getKnown(): Set<NoArgType<Potion>> {
    return Potion.statusHandler().known()
  }

  public static getUnknown(): Set<NoArgType<Potion>> {
    return Potion.statusHandler().unknown()
  }

  public static allKnown(): boolean {
    return Potion.statusHandler().known().size === late.PotionKinds.all().length
  }

  protected splash(cell: number): void {
    // Only with a live scene: picking the colour reads the item sheet, and a
    // headless run has no textures. Same guard as the banners.
    if (Game.getScene() === null) {
      return
    }

    // The colour is sampled from the potion's own icon, so each splashes the
    // liquid it was.
    const color = ItemSprite.pick(this.image, 8, 10)
    Splash.atCell(cell, color, 5)
  }
}

// Dungeon reaches Potion through `late`; see late.ts.
bindLate('Potion', Potion)

// Named in content data (a loot category's parent).
registerType('com.watabou.pixeldungeon.items.potions.Potion', Potion)
