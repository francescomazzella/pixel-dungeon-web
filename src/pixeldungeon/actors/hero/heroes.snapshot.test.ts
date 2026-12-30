/*
 * Pixel Dungeon Web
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

import { describe, expect, it } from 'vitest'
import '@/pixeldungeon/registry'
import { nameOfClass } from '@/java/registry'
import { Random } from '@/watabou/utils/Random'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Statistics } from '@/pixeldungeon/Statistics'
import type { Item } from '@/pixeldungeon/items/Item'
import { Generator } from '@/pixeldungeon/items/Generator'
import { Level } from '@/pixeldungeon/levels/Level'
import { Potion } from '@/pixeldungeon/items/potions/Potion'
import { Scroll } from '@/pixeldungeon/items/scrolls/Scroll'
import { Dart } from '@/pixeldungeon/items/weapon/missiles/Dart'
import { WandOfMagicMissile } from '@/pixeldungeon/items/wands/WandOfMagicMissile'
import { EquipableItem } from '@/pixeldungeon/items/EquipableItem'
import { PotionOfStrength } from '@/pixeldungeon/items/potions/PotionOfStrength'
import { ScrollOfIdentify } from '@/pixeldungeon/items/scrolls/ScrollOfIdentify'
import { ScrollOfMagicMapping } from '@/pixeldungeon/items/scrolls/ScrollOfMagicMapping'
import { QuickSlot } from '@/pixeldungeon/ui/QuickSlot'
import { Badges } from '@/pixeldungeon/Badges'
import { Hero } from './Hero'
import { HERO_CLASSES, HeroClasses } from './HeroClass'
import { HERO_SUBCLASSES, HeroSubClasses } from './HeroSubClass'

/**
 * What each class starts with and how it reads, frozen from the code as
 * ported. Moving the classes into data (content/heroes.ts) must leave this
 * file unchanged.
 */

const named = (o: object): string =>
  (nameOfClass(o.constructor as never) ?? o.constructor.name).replace('com.watabou.pixeldungeon.', '')

const item = (i: Item | null) =>
  i === null ? null : [named(i), i.getQuantity(), i.getLevel(), i.isIdentified(), i.getName()].join(' ')

describe('the hero classes, as ported', () => {
  it('match the snapshot', async () => {
    const out: Record<string, unknown> = {}
    for (const cl of HERO_CLASSES) {
      Random.pushGenerator(1)
      try {
        Actor.clear()
        Dungeon.depth = 1
        Statistics.deepestFloor = 1
        Dungeon.challenges = 0
        Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)
        Generator.reset()
        Potion.initColors()
        Scroll.initLabels()
        QuickSlot.primaryValue = null
        const hero = new Hero()
        Dungeon.hero = hero
        HeroClasses.initHero(cl, hero)
        const b = hero.belongings
        const slot = QuickSlot.primaryValue as unknown
        const dart = new Dart()
        const wand = new WandOfMagicMissile()
        out[cl] = {
          title: HeroClasses.title(cl),
          perks: HeroClasses.perks(cl),
          sprite: HeroClasses.spritesheet(cl),
          mastery: HeroClasses.masteryBadge(cl),
          ordinal: HeroClasses.ordinal(cl),
          file: Dungeon.gameFile(cl),
          str: hero.STR,
          ht: hero.HT,
          hp: hero.HP,
          awareness: hero.awareness,
          weapon: item(b.weapon),
          armor: item(b.armor),
          rings: [item(b.ring1), item(b.ring2)],
          backpack: b.backpack.items.map(item),
          quickslot:
            slot === null
              ? null
              : typeof slot === 'function'
                ? 'class ' + nameOfClass(slot as never)
                : item(slot as Item),
          known: {
            strength: new PotionOfStrength().isKnown(),
            identify: new ScrollOfIdentify().isKnown(),
            mapping: new ScrollOfMagicMapping().isKnown(),
          },
          dart: {
            accuracy: dart.acuracyFactor(hero),
            speed: dart.speedFactor(hero),
            equips: dart.actions(hero).includes(EquipableItem.AC_EQUIP),
          },
          wandEquips: wand.actions(hero).includes(EquipableItem.AC_EQUIP),
        }
      } finally {
        Random.popGenerator()
      }
    }
    const subs: Record<string, unknown> = {}
    for (const sub of HERO_SUBCLASSES) {
      subs[sub] = { title: HeroSubClasses.title(sub), desc: HeroSubClasses.desc(sub) }
    }
    out.subclasses = subs
    out.unlocked = Badges.isUnlocked('BOSS_SLAIN_3')
    await expect(JSON.stringify(out, null, 2) + '\n').toMatchFileSnapshot('./heroes.snapshot.json')
  })
})
