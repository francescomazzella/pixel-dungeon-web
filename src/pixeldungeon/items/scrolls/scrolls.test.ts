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

import '@/pixeldungeon/registry'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Blindness } from '@/pixeldungeon/actors/buffs/Blindness'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Burning } from '@/pixeldungeon/actors/buffs/Burning'
import { Sleep } from '@/pixeldungeon/actors/buffs/Sleep'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { Rat } from '@/pixeldungeon/actors/mobs/Rat'
import { MirrorImage } from '@/pixeldungeon/actors/mobs/npcs/MirrorImage'
import { Heap } from '@/pixeldungeon/items/Heap'
import { Item } from '@/pixeldungeon/items/Item'
import { PotionOfHealing } from '@/pixeldungeon/items/potions/PotionOfHealing'
import '@/pixeldungeon/items/potions/PotionKinds'
import { ShortSword } from '@/pixeldungeon/items/weapon/melee/ShortSword'
import { Level } from '@/pixeldungeon/levels/Level'
import { SewerLevel } from '@/pixeldungeon/levels/SewerLevel'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { InventoryScroll } from './InventoryScroll'
import { Scroll } from './Scroll'
import { ScrollKinds } from './ScrollKinds'
import { ScrollOfIdentify } from './ScrollOfIdentify'
import { ScrollOfLullaby } from './ScrollOfLullaby'
import { ScrollOfMagicMapping } from './ScrollOfMagicMapping'
import { ScrollOfMirrorImage } from './ScrollOfMirrorImage'
import { ScrollOfPsionicBlast } from './ScrollOfPsionicBlast'
import { ScrollOfTeleportation } from './ScrollOfTeleportation'
import { ScrollOfUpgrade } from './ScrollOfUpgrade'

function newGame(): Hero {
  Actor.clear()
  Dungeon.depth = 1
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)
  const hero = new Hero()
  Dungeon.hero = hero

  const level = new SewerLevel()
  // Built as Dungeon.newLevel builds it, with no current level: Level.drop
  // would otherwise consult the previous floor's static pit map.
  Dungeon.level = null as unknown as Level
  level.create()
  Dungeon.level = level

  HeroClasses.initHero('WARRIOR', hero)
  Dungeon.switchLevel(level, level.entrance)

  return hero
}

/** Picks the scroll up, then reads it, as the item window's READ does. */
function read(scroll: Scroll, hero: Hero): void {
  scroll.collect(hero.belongings.backpack)
  scroll.execute(hero, Scroll.AC_READ)
}

/**
 * An inventory scroll opens the backpack window to choose from, which needs a
 * scene. This skips the window and makes the choice it would have reported.
 */
function readAt(scroll: InventoryScroll, hero: Hero, item: Item): void {
  ;(Item as unknown as { curUser: Hero }).curUser = hero
  ;(scroll as unknown as { onItemSelected(item: Item): void }).onItemSelected(item)
}

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

beforeEach(() => {
  Dungeon.hero = null
  Scroll.initLabels()
})

describe('unidentified scrolls', () => {
  it('go by a rune, a different one for each kind', () => {
    const names = new Set(ScrollKinds.all().map((Kind) => new Kind().getName()))

    expect(names.size).toBe(ScrollKinds.all().length)
    for (const name of names) {
      expect(name).toMatch(/^scroll "[A-Z]+"$/)
    }
  })

  it('are identified by reading one', () => {
    const hero = newGame()
    const scroll = new ScrollOfMagicMapping()
    expect(scroll.isKnown()).toBe(false)

    read(scroll, hero)

    expect(new ScrollOfMagicMapping().isKnown()).toBe(true)
    expect(new ScrollOfMagicMapping().getName()).toBe('Scroll of Magic Mapping')
  })

  it('cannot be read while blind', () => {
    const hero = newGame()
    Buff.affectFor(hero, Blindness, 5)

    const scroll = new ScrollOfMagicMapping()
    read(scroll, hero)

    expect(scroll.isKnown()).toBe(false)
    expect(hero.belongings.backpack.items).toContain(scroll)
  })
})

describe('the scrolls', () => {
  it('magic mapping maps every discoverable cell', () => {
    const hero = newGame()
    Dungeon.level.mapped.fill(false)

    read(new ScrollOfMagicMapping(), hero)

    for (let i = 0; i < Level.LENGTH; i++) {
      if (Level.discoverable[i]) {
        expect(Dungeon.level.mapped[i]).toBe(true)
      }
    }
  })

  it('teleportation puts the reader somewhere else on the level', () => {
    const hero = newGame()
    const start = hero.pos

    read(new ScrollOfTeleportation(), hero)

    expect(hero.pos).not.toBe(start)
    expect(Level.passable[hero.pos]).toBe(true)
  })

  it('lullaby puts what the reader can see to sleep', () => {
    const hero = newGame()

    const rat = new Rat()
    rat.pos = Level.NEIGHBOURS4.map((d) => hero.pos + d).find((c) => Level.passable[c]) as number
    Dungeon.level.mobs.add(rat)
    rat.state = rat.HUNTING
    Dungeon.level.updateFieldOfView(hero)

    read(new ScrollOfLullaby(), hero)

    expect(rat.buff(Sleep)).not.toBeNull()
  })

  it('psionic blast blinds the reader too', () => {
    const hero = newGame()

    read(new ScrollOfPsionicBlast(), hero)

    expect(hero.buff(Blindness)).not.toBeNull()
  })

  it('identify reveals the chosen item', () => {
    const hero = newGame()
    const potion = new PotionOfHealing()
    potion.collect(hero.belongings.backpack)
    expect(potion.isKnown()).toBe(false)

    readAt(new ScrollOfIdentify(), hero, potion)

    expect(potion.isKnown()).toBe(true)
  })

  it('upgrade raises the chosen item a level and lifts its curse', () => {
    const hero = newGame()
    const sword = new ShortSword()
    sword.cursed = true
    const level = sword.getLevel()

    readAt(new ScrollOfUpgrade(), hero, sword)

    expect(sword.getLevel()).toBe(level + 1)
    expect(sword.cursed).toBe(false)
  })
})

describe('mirror image', () => {
  function images(): MirrorImage[] {
    return [...Dungeon.level.mobs].filter((m) => m instanceof MirrorImage) as MirrorImage[]
  }

  function freeNeighbours(hero: Hero): number[] {
    return Level.NEIGHBOURS8.map((n) => hero.pos + n).filter(
      (c) => Actor.findChar(c) === null && (Level.passable[c] || Level.avoid[c]),
    )
  }

  it('makes three images beside the reader, and is known by it', () => {
    const hero = newGame()
    expect(freeNeighbours(hero).length).toBeGreaterThanOrEqual(3)

    const scroll = new ScrollOfMirrorImage()
    read(scroll, hero)

    const made = images()
    expect(made.length).toBe(3)
    for (const image of made) {
      expect(Level.adjacent(image.pos, hero.pos)).toBe(true)
    }
    // Three images on three different cells.
    expect(new Set(made.map((m) => m.pos)).size).toBe(3)
    expect(scroll.isKnown()).toBe(true)
  })

  it('makes only as many as there is room for, and none means it stays unknown', () => {
    const hero = newGame()
    // Wall the reader in on every side.
    for (const n of Level.NEIGHBOURS8) {
      Dungeon.level.map[hero.pos + n] = Terrain.WALL
      Level.passable[hero.pos + n] = false
      Level.avoid[hero.pos + n] = false
    }

    const scroll = new ScrollOfMirrorImage()
    read(scroll, hero)

    expect(images().length).toBe(0)
    expect(scroll.isKnown()).toBe(false)
  })
})

describe('fire', () => {
  it('burns a scroll out of the pack', () => {
    const hero = newGame()
    hero.belongings.backpack.items.length = 0
    hero.HT = hero.HP = 1000

    const scroll = new ScrollOfMagicMapping()
    scroll.collect(hero.belongings.backpack)

    const burning = Buff.affect(hero, Burning) as Burning
    burning.reignite(hero)
    ;(burning as unknown as { act(): boolean }).act()

    expect(hero.belongings.backpack.items).not.toContain(scroll)
  })

  it('burns the scrolls in a pile, and leaves the rest', () => {
    newGame()
    const heap = new Heap()
    heap.drop(new ScrollOfMagicMapping())
    heap.drop(new PotionOfHealing())

    heap.burn()

    expect(heap.items.some((item) => item instanceof Scroll)).toBe(false)
    expect(heap.items.length).toBe(1)
  })
})
