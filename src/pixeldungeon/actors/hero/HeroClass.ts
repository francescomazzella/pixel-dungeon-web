/*
 * Pixel Dungeon
 * Copyright (C) 2012-2015 Oleg Dolya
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
import { type Badge, Badges } from '@/pixeldungeon/Badges'
import { bindLate, late } from '@/pixeldungeon/late'
import { QuickSlot } from '@/pixeldungeon/ui/QuickSlot'
import type { EquipableItem } from '@/pixeldungeon/items/EquipableItem'
import type { Item } from '@/pixeldungeon/items/Item'
import type { Ring } from '@/pixeldungeon/items/rings/Ring'
import type { Armor } from '@/pixeldungeon/items/armor/Armor'
import type { KindOfWeapon } from '@/pixeldungeon/items/KindOfWeapon'
import type { Hero } from './Hero'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Content } from '@/pixeldungeon/content/Content'
import { Strings } from '@/pixeldungeon/content/Strings'
import type { HeroClassDef, HeroTrait, KitItemDef } from '@/pixeldungeon/content/types'

/** Upstream `HeroClass`, in declaration order — the order `ordinal()` and saves use. */
export const HERO_CLASSES = ['WARRIOR', 'MAGE', 'ROGUE', 'HUNTRESS'] as const

/**
 * Upstream's four, and a mod's (`mymod:Knight`). Web addition (PORTING.md,
 * "Content as data"): what each is lives in content/heroes.ts.
 */
export type HeroClass = (typeof HERO_CLASSES)[number] | `${string}:${string}`

/**
 * Upstream is an enum with methods; here each method reads the class's
 * entry in the content (content/heroes.ts).
 */
export class HeroClasses {
  private constructor() {}

  /** Every class there is: upstream's four, then mods'. */
  public static all(): HeroClass[] {
    return Content.heroClassIds() as HeroClass[]
  }

  public static def(cl: HeroClass): HeroClassDef {
    return Content.heroClass(cl)
  }

  /** Whether `hero`'s class has `trait` (upstream checks the class by name). */
  public static has(hero: Hero, trait: HeroTrait): boolean {
    return Content.heroClass(hero.heroClass).traits.includes(trait)
  }

  /**
   * Upstream's initCommon and initWarrior (and the rest): the kit, laid out
   * in one order for every class -- stats, armour, weapon, ring, backpack,
   * quickslot, what is known.
   */
  public static initHero(cl: HeroClass, hero: Hero): void {
    hero.heroClass = cl
    const def = HeroClasses.def(cl)

    if (def.str !== undefined) {
      hero.STR = hero.STR + def.str
    }
    if (def.hp !== undefined) {
      hero.HP = hero.HT += def.hp
    }

    hero.belongings.armor = HeroClasses.make<Armor>({ item: def.armor })
    hero.belongings.weapon = HeroClasses.make<KindOfWeapon>({ item: def.weapon })

    if (def.ring !== undefined) {
      const ring = HeroClasses.make<Ring>(def.ring)
      hero.belongings.ring1 = ring
      ring.activate(hero)
    }

    let quick: Item | null = null
    for (const kit of def.items) {
      const item = HeroClasses.make(kit)
      // Upstream collects into Dungeon.hero's pack, which is this hero's.
      item.collect(hero.belongings.backpack)
      if (
        def.quickslot !== undefined &&
        quick === null &&
        item instanceof Content.classOf<new () => Item>(def.quickslot)
      ) {
        quick = item
      }
    }
    if (quick !== null) {
      // A stack's class, not one stack: whatever darts he holds fill the slot.
      QuickSlot.primaryValue = quick.stackable ? (quick.constructor as typeof Item) : quick
    }

    for (const id of def.known) {
      ;(new (Content.classOf<new () => Item>(id))() as unknown as { setKnown(): void }).setKnown()
    }

    const mastery = HeroClasses.masteryBadge(cl)
    if (mastery !== null && Badges.isUnlocked(mastery)) {
      new late.TomeOfMastery().collect(hero.belongings.backpack)
    }

    hero.updateAwareness()
  }

  /** A kit item: made, stacked, upgraded and identified, as upstream hands them out. */
  private static make<T extends Item = Item>(kit: KitItemDef): T {
    const item = new (Content.classOf<new () => T>(kit.item))()
    if (kit.quantity !== undefined) {
      item.setQuantity(kit.quantity)
    }
    for (let i = 0; i < (kit.upgrade ?? 0); i++) {
      item.upgrade()
    }
    item.identify()
    return item
  }

  /** The badge that unlocks this class's Tome of Mastery, if it has one. */
  public static masteryBadge(cl: HeroClass): Badge | null {
    return (HeroClasses.def(cl).mastery as Badge | undefined) ?? null
  }

  /** The badge that unlocks the class, if it is locked at first. */
  public static unlockedBy(cl: HeroClass): Badge | null {
    return (HeroClasses.def(cl).unlockedBy as Badge | undefined) ?? null
  }

  public static title(cl: HeroClass): string {
    return Strings.words(HeroClasses.def(cl).title)
  }

  /** What the class-description window lists. */
  public static perks(cl: HeroClass): readonly string[] {
    return HeroClasses.def(cl).perks.map((p) => Strings.words(p))
  }

  public static spritesheet(cl: HeroClass): string {
    return HeroClasses.def(cl).sprite
  }

  /** The two subclasses the Tome of Mastery offers, in its order. */
  public static subclasses(cl: HeroClass): readonly [string, string] {
    return HeroClasses.def(cl).subclasses
  }

  public static ordinal(cl: HeroClass): number {
    return HeroClasses.all().indexOf(cl)
  }

  private static readonly CLASS = 'class'

  /** Upstream `heroClass.storeInBundle( bundle )`. */
  public static storeInBundle(cl: HeroClass, bundle: Bundle): void {
    bundle.put(HeroClasses.CLASS, cl)
  }

  /** As restoreInBundle, but a class no longer in the content keeps its name (rankings). */
  public static restoreLoose(bundle: Bundle): HeroClass {
    const value = bundle.getString(HeroClasses.CLASS)
    return value.length === 0 ? 'ROGUE' : (value as HeroClass)
  }

  /** Its icon (ui/Icons.ts), or the warrior's for a class no longer in the content. */
  public static icon(cl: HeroClass): string {
    return Content.hasHeroClass(cl) ? HeroClasses.def(cl).icon : 'WARRIOR'
  }

  /** Upstream throws on an unknown name (valueOf); an empty one means ROGUE. */
  public static restoreInBundle(bundle: Bundle): HeroClass {
    const value = bundle.getString(HeroClasses.CLASS)
    if (value.length === 0) {
      return 'ROGUE'
    }
    if (!Content.hasHeroClass(value)) {
      throw new Error(`HeroClass.valueOf: no class "${value}"`)
    }
    return value as HeroClass
  }
}

// HeroSprite reaches HeroClasses through `late`; see late.ts.
bindLate('HeroClasses', HeroClasses)
