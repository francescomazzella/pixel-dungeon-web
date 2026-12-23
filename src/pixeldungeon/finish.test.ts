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

// The last stubs: the pick-up announcement, the second quickslot's save, and
// the two settings that act at once.

import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import '@/pixeldungeon/registry'
import { Game } from '@/watabou/noosa/Game'
import { Bundle } from '@/watabou/utils/Bundle'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { PixelDungeon } from '@/pixeldungeon/PixelDungeon'
import { Statistics } from '@/pixeldungeon/Statistics'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { Bleeding } from '@/pixeldungeon/actors/buffs/Bleeding'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Charm } from '@/pixeldungeon/actors/buffs/Charm'
import { Cripple } from '@/pixeldungeon/actors/buffs/Cripple'
import { Fury } from '@/pixeldungeon/actors/buffs/Fury'
import { Light } from '@/pixeldungeon/actors/buffs/Light'
import { Slow } from '@/pixeldungeon/actors/buffs/Slow'
import { Vertigo } from '@/pixeldungeon/actors/buffs/Vertigo'
import { Weakness } from '@/pixeldungeon/actors/buffs/Weakness'
import { Bestiary } from '@/pixeldungeon/actors/mobs/Bestiary'
import { DM300 } from '@/pixeldungeon/actors/mobs/DM300'
import { Goo } from '@/pixeldungeon/actors/mobs/Goo'
import { King } from '@/pixeldungeon/actors/mobs/King'
import { Rat } from '@/pixeldungeon/actors/mobs/Rat'
import { Tengu } from '@/pixeldungeon/actors/mobs/Tengu'
import { BurningFist, RottingFist, Yog } from '@/pixeldungeon/actors/mobs/Yog'
import { ScrollOfWipeOut } from '@/pixeldungeon/items/scrolls/ScrollOfWipeOut'
import { Dewdrop } from '@/pixeldungeon/items/Dewdrop'
import { Item } from '@/pixeldungeon/items/Item'
import { PotionOfStrength } from '@/pixeldungeon/items/potions/PotionOfStrength'
import { ScrollOfUpgrade } from '@/pixeldungeon/items/scrolls/ScrollOfUpgrade'
import { Level } from '@/pixeldungeon/levels/Level'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { TitleScene } from '@/pixeldungeon/scenes/TitleScene'
import { QuickSlot } from '@/pixeldungeon/ui/QuickSlot'
import { Toolbar } from '@/pixeldungeon/ui/Toolbar'
import { GLog } from '@/pixeldungeon/utils/GLog'

function newGame(): Hero {
  Actor.clear()
  Dungeon.depth = 0
  Statistics.deepestFloor = 0
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)
  const hero = new Hero()
  Dungeon.hero = hero
  HeroClasses.initHero('WARRIOR', hero)
  const level = Dungeon.newLevel()
  Dungeon.switchLevel(level, level.entrance)
  Actor.occupyCell(hero)
  return hero
}

/** Puts the item under the hero and has him pick it up. */
function pickUp(hero: Hero, item: Item): void {
  Dungeon.level.drop(item, hero.pos)
  hero.handle(hero.pos)
}

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

describe('picking up', () => {
  it('announces a known potion of strength in the highlight colour, and other things plainly', () => {
    const hero = newGame()
    const p = vi.spyOn(GLog, 'p').mockImplementation(() => {})
    const i = vi.spyOn(GLog, 'i').mockImplementation(() => {})

    // The warrior knows strength from the start.
    pickUp(hero, new PotionOfStrength())
    expect(p).toHaveBeenCalledWith('You now have %s', 'Potion of Strength')

    p.mockClear()
    const scroll = new ScrollOfUpgrade()
    expect(scroll.isKnown()).toBe(false)
    pickUp(hero, scroll)
    expect(p).not.toHaveBeenCalled()
    expect(i.mock.calls.some((c) => c[0] === 'You now have %s')).toBe(true)
  })

  it('announces an unknown potion of strength plainly', () => {
    const hero = newGame()
    const potion = new PotionOfStrength()
    // The warrior knows strength from the start; take that knowledge away.
    vi.spyOn(potion, 'isKnown').mockReturnValue(false)
    const p = vi.spyOn(GLog, 'p').mockImplementation(() => {})
    pickUp(hero, potion)
    expect(p).not.toHaveBeenCalled()
  })

  it('says nothing for a dewdrop', () => {
    const hero = newGame()
    const p = vi.spyOn(GLog, 'p').mockImplementation(() => {})
    const i = vi.spyOn(GLog, 'i').mockImplementation(() => {})
    pickUp(hero, new Dewdrop())
    expect([...p.mock.calls, ...i.mock.calls].some((c) => c[0] === 'You now have %s')).toBe(false)
  })
})

describe('the second quickslot', () => {
  it('is saved only while it is shown', () => {
    const hero = newGame()
    const scroll = new ScrollOfUpgrade()
    scroll.collect(hero.belongings.backpack)
    QuickSlot.secondaryValue = ScrollOfUpgrade

    const shown = vi.spyOn(Toolbar, 'secondQuickslot').mockReturnValue(false)
    let bundle = new Bundle()
    QuickSlot.save(bundle)
    expect(bundle.contains('quickslot2')).toBe(false)
    bundle = new Bundle()
    QuickSlot.saveItem(bundle, ScrollOfUpgrade as never)
    expect(bundle.contains('quickslot2')).toBe(false)

    shown.mockReturnValue(true)
    bundle = new Bundle()
    QuickSlot.save(bundle)
    expect(bundle.contains('quickslot2')).toBe(true)
    bundle = new Bundle()
    QuickSlot.saveItem(bundle, ScrollOfUpgrade as never)
    expect(bundle.contains('quickslot2')).toBe(true)

    QuickSlot.secondaryValue = null
  })
})

describe('the settings', () => {
  it('scaling the UI up rebuilds from the title; brightness lights a game in progress', () => {
    const switchScene = vi.spyOn(Game, 'switchScene').mockImplementation(() => {})
    PixelDungeon.setScaleUp(PixelDungeon.scaleUp())
    expect(switchScene).toHaveBeenCalledWith(TitleScene)

    const brightness = vi.fn()
    GameScene.scene = { brightness } as unknown as GameScene
    PixelDungeon.setBrightness(true)
    expect(brightness).toHaveBeenCalledWith(true)
    GameScene.scene = null
    PixelDungeon.setBrightness(false)
  })
})

/** A stand-in sprite: real ones need textures. It records what it is told. */
function fakeSprite() {
  return { showStatus: vi.fn(), add: vi.fn(), idle: vi.fn(), remove: vi.fn() }
}

describe('buffs announced as they land', () => {
  it('a creature shows slowed, crippled, bleeding and dizzy over its head', () => {
    newGame()
    for (const [type, text] of [
      [Slow, 'slowed'],
      [Cripple, 'crippled'],
      [Bleeding, 'bleeding'],
      [Vertigo, 'dizzy'],
    ] as const) {
      const rat = new Rat()
      const sprite = fakeSprite()
      rat.sprite = sprite as never
      Buff.affect(rat, type as never)
      expect(
        sprite.showStatus.mock.calls.map((c) => c[1]),
        text,
      ).toContain(text)
    }
  })

  it('the hero is told of weakness, fury, charm, a limp, bleeding and dizziness, and lit by a torch', () => {
    for (const [type, text] of [
      [Weakness, 'You feel weakened!'],
      [Fury, 'You become furious!'],
      [Charm, 'You are charmed!'],
      [Cripple, 'You are crippled!'],
      [Bleeding, 'You are bleeding!'],
      [Vertigo, 'Everything is spinning around you!'],
    ] as const) {
      const hero = newGame()
      hero.sprite = fakeSprite() as never
      const w = vi.spyOn(GLog, 'w').mockImplementation(() => {})
      Buff.affect(hero, type as never)
      expect(w, text).toHaveBeenCalledWith(text)
      w.mockRestore()
    }

    const hero = newGame()
    const sprite = fakeSprite()
    hero.sprite = sprite as never
    Buff.affect(hero, Light)
    expect(sprite.add).toHaveBeenCalledWith('ILLUMINATED')
  })

  it('fury shows over the hero, and dizziness stops what he is doing', () => {
    const hero = newGame()
    const sprite = fakeSprite()
    hero.sprite = sprite as never
    vi.spyOn(GLog, 'w').mockImplementation(() => {})
    Buff.affect(hero, Fury)
    expect(sprite.showStatus.mock.calls.map((c) => c[1])).toContain('furious')

    const interrupt = vi.spyOn(hero, 'interrupt')
    Buff.affect(hero, Vertigo)
    expect(interrupt).toHaveBeenCalled()
  })
})

describe('the bosses', () => {
  it('are Goo, Tengu, DM-300, the King, Yog and his fists, and nothing else', () => {
    for (const Boss of [Goo, Tengu, DM300, King, Yog, BurningFist, RottingFist]) {
      expect(Bestiary.isBoss(new Boss()), Boss.name).toBe(true)
    }
    expect(Bestiary.isBoss(new Rat())).toBe(false)
  })

  it('outlast a Scroll of Wipe Out, which kills everything else', () => {
    const hero = newGame()
    const goo = new Goo()
    const rat = new Rat()
    for (const mob of [goo, rat]) {
      mob.pos = Dungeon.level.randomRespawnCell()
      Dungeon.level.mobs.add(mob)
      Actor.add(mob)
    }
    vi.spyOn(GameScene, 'flash').mockImplementation(() => {})
    // The reader, as Item.execute sets him.
    ;(Item as unknown as { curUser: Hero }).curUser = hero
    ;(ScrollOfWipeOut.prototype as unknown as { doRead(): void }).doRead.call(new ScrollOfWipeOut())
    expect(goo.isAlive()).toBe(true)
    expect(rat.isAlive()).toBe(false)
    expect(hero.isAlive()).toBe(true)
  })
})
