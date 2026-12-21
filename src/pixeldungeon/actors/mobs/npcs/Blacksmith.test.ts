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

import { beforeEach, describe, expect, it, vi } from 'vitest'

// A window cannot be laid out without GL. WndQuest is swapped for a recorder,
// so interact() runs for real; closing it is onBackPressed, as upstream.
const shown: { text: string; wnd: { onBackPressed(): void } }[] = []
vi.mock('@/pixeldungeon/windows/WndQuest', () => ({
  WndQuest: class {
    constructor(_npc: unknown, text: string) {
      shown.push({ text, wnd: this as unknown as { onBackPressed(): void } })
    }
    public onBackPressed(): void {}
    protected onSelect(_index: number): void {}
  },
}))

import '@/pixeldungeon/registry'
import { Bundle } from '@/watabou/utils/Bundle'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Journal } from '@/pixeldungeon/Journal'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Bat } from '@/pixeldungeon/actors/mobs/Bat'
import { Rat } from '@/pixeldungeon/actors/mobs/Rat'
import { ClothArmor } from '@/pixeldungeon/items/armor/ClothArmor'
import { LeatherArmor } from '@/pixeldungeon/items/armor/LeatherArmor'
import { DarkGold } from '@/pixeldungeon/items/quest/DarkGold'
import { Pickaxe } from '@/pixeldungeon/items/quest/Pickaxe'
import { CavesLevel } from '@/pixeldungeon/levels/CavesLevel'
import { BlacksmithPainter } from '@/pixeldungeon/levels/painters/BlacksmithPainter'
import { Level } from '@/pixeldungeon/levels/Level'
import type { Room } from '@/pixeldungeon/levels/Room'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Blacksmith } from './Blacksmith'

function newGame(depth: number): Hero {
  Actor.clear()
  Journal.reset()
  Blacksmith.Quest.reset()
  shown.length = 0

  Dungeon.depth = depth
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)

  const hero = new Hero()
  Dungeon.hero = hero

  const level = new CavesLevel()
  // Built as Dungeon.newLevel builds it, with no current level: Level.drop
  // would otherwise consult the previous floor's static pit map.
  Dungeon.level = null as unknown as Level
  level.create()
  Dungeon.level = level

  hero.pos = level.entrance
  Actor.add(hero)
  return hero
}

function trollOnLevel(): Blacksmith | undefined {
  return [...Dungeon.level.mobs].find((m) => m instanceof Blacksmith) as Blacksmith | undefined
}

function forge(): Room | undefined {
  return (Dungeon.level as unknown as { rooms: Set<Room> }).rooms
    ? [...(Dungeon.level as unknown as { rooms: Iterable<Room> }).rooms].find((r) => r.type === 'BLACKSMITH')
    : undefined
}

/** Depth 14 rolls Random.Int(1), so the troll is certain if a room fits him. */
function spawnTroll(alternative: boolean): Blacksmith {
  for (let n = 0; n < 200; n++) {
    newGame(14)
    const troll = trollOnLevel()
    if (troll !== undefined && Blacksmith.Quest.alternative === alternative) {
      return troll
    }
  }
  throw new Error('no troll in 200 games')
}

function journalHasTroll(): boolean {
  return Journal.records.some((r) => r.feature === 'TROLL')
}

describe('the troll blacksmith', () => {
  beforeEach(() => {
    Blacksmith.Quest.reset()
  })

  it('is never on the first floor of the caves', () => {
    for (let n = 0; n < 30; n++) {
      newGame(11)
      expect(forge()).toBeUndefined()
      expect(trollOnLevel()).toBeUndefined()
    }
  })

  it('keeps his forge in a room ringed with fire traps, with two pieces of gear', () => {
    const troll = spawnTroll(false)
    const room = forge()
    expect(room).toBeDefined()
    if (room === undefined) return

    expect(room.insideCell(troll.pos)).toBe(true)
    // The first inner ring is traps, broken only where a door's path runs through.
    const traps = [...Array(Level.LENGTH).keys()].filter(
      (c) => room.insideCell(c) && Dungeon.level.map[c] === Terrain.FIRE_TRAP,
    )
    expect(traps.length).toBeGreaterThan(0)

    // Two items -- counted as items, since the two drops can land on one
    // cell and share a heap, as they can upstream.
    const gear = Dungeon.level.heaps
      .values()
      .filter((h) => room.insideCell(h.pos))
      .reduce((n, h) => n + h.items.length, 0)
    expect(gear).toBe(2)
    // He never stands on one of them.
    expect(Dungeon.level.heaps.get(troll.pos)).toBeNull()
  })

  it('never puts the troll on one of the items in his forge', () => {
    spawnTroll(false)
    const level = Dungeon.level
    const room = forge() as Room

    // Each repaint starts from an empty forge, drops its two items and places
    // a troll. Letting the heaps pile up instead would in time cover every
    // cell he could take, and the painter's own search would never end.
    for (let n = 0; n < 200; n++) {
      for (const heap of level.heaps.values()) {
        if (room.insideCell(heap.pos)) {
          level.heaps.remove(heap.pos)
        }
      }
      for (const old of [...level.mobs].filter((m) => m instanceof Blacksmith)) {
        level.mobs.delete(old)
        Actor.freeCell(old.pos)
      }

      BlacksmithPainter.paint(level, room)
      const placed = [...level.mobs].find((m) => m instanceof Blacksmith) as Blacksmith
      expect(level.heaps.get(placed.pos)).toBeNull()
    }
  })

  it('cannot be hurt', () => {
    const troll = spawnTroll(false)
    troll.damage(1000, null)
    expect(troll.HP).toBe(1)
  })

  it('round-trips the quest through a save', () => {
    spawnTroll(true)
    Blacksmith.Quest.given = true

    const bundle = new Bundle()
    Blacksmith.Quest.storeInBundle(bundle)
    Blacksmith.Quest.reset()
    Blacksmith.Quest.restoreFromBundle(Bundle.read(Bundle.write(bundle)) as Bundle)

    expect(Blacksmith.Quest.spawned).toBe(true)
    expect(Blacksmith.Quest.alternative).toBe(true)
    expect(Blacksmith.Quest.given).toBe(true)
  })
})

describe('the quest', () => {
  it('is taken, and the pickaxe handed over, only when his window is closed', () => {
    const troll = spawnTroll(false)
    const hero = Dungeon.hero as Hero

    troll.interact()
    expect(shown.at(-1)?.text).toContain('_dark gold ore_')
    expect(Blacksmith.Quest.given).toBe(false)
    expect(hero.belongings.getItem(Pickaxe)).toBeNull()
    expect(journalHasTroll()).toBe(true)

    shown.at(-1)?.wnd.onBackPressed()
    expect(Blacksmith.Quest.given).toBe(true)
    expect(hero.belongings.getItem(Pickaxe)).not.toBeNull()
  })

  it('asks for the blood instead, half the time', () => {
    const troll = spawnTroll(true)
    troll.interact()
    expect(shown.at(-1)?.text).toContain('_kill a bat_')
  })

  it('wants all fifteen pieces of ore, and takes them with the pickaxe', () => {
    const troll = spawnTroll(false)
    const hero = Dungeon.hero as Hero
    troll.interact()
    shown.at(-1)?.wnd.onBackPressed()

    const gold = new DarkGold()
    gold.setQuantity(14)
    gold.collect(hero.belongings.backpack)

    troll.interact()
    expect(shown.at(-1)?.text).toBe('Dark gold ore. 15 pieces. Seriously, is it dat hard?')
    expect(Blacksmith.Quest.completed).toBe(false)

    const more = new DarkGold()
    more.collect(hero.belongings.backpack)
    expect(hero.belongings.getItem(DarkGold)?.getQuantity()).toBe(15)

    troll.interact()
    expect(shown.at(-1)?.text).toBe('Oh, you have returned... Better late dan never.')
    expect(Blacksmith.Quest.completed).toBe(true)
    expect(hero.belongings.getItem(DarkGold)).toBeNull()
    expect(hero.belongings.getItem(Pickaxe)).toBeNull()
  })

  it('asks where his pickaxe is, if the hero has lost it', () => {
    const troll = spawnTroll(true)
    const hero = Dungeon.hero as Hero
    troll.interact()
    shown.at(-1)?.wnd.onBackPressed()

    hero.belongings.getItem(Pickaxe)?.detach(hero.belongings.backpack)
    troll.interact()
    expect(shown.at(-1)?.text).toBe("Are you kiddin' me? Where is my pickaxe?!")
  })

  it('takes a bloodied pickaxe for the blood quest', () => {
    const troll = spawnTroll(true)
    const hero = Dungeon.hero as Hero
    troll.interact()
    shown.at(-1)?.wnd.onBackPressed()

    troll.interact()
    expect(shown.at(-1)?.text).toBe('I said I need bat blood on the pickaxe. Chop chop!')

    const pick = hero.belongings.getItem(Pickaxe) as Pickaxe
    pick.bloodStained = true
    troll.interact()
    expect(Blacksmith.Quest.completed).toBe(true)
    expect(hero.belongings.getItem(Pickaxe)).toBeNull()
  })

  it('tells the hero to get lost once he has reforged', () => {
    const troll = spawnTroll(false)
    Blacksmith.Quest.given = true
    Blacksmith.Quest.completed = true
    Blacksmith.Quest.reforged = true

    troll.interact()
    expect(shown.at(-1)?.text).toBe("I'm busy. Get lost!")
  })
})

describe('the pickaxe', () => {
  beforeEach(() => {
    newGame(12)
  })

  it('is bloodied only by the blow that kills a bat', () => {
    const hero = Dungeon.hero as Hero
    const pick = new Pickaxe()

    const bat = new Bat()
    bat.HP = 10
    pick.proc(hero, bat, 5)
    expect(pick.bloodStained).toBe(false)

    pick.proc(hero, bat, 10)
    expect(pick.bloodStained).toBe(true)
    expect(pick.glowing()?.color).toBe(0x550000)
  })

  it('is not bloodied by killing anything else', () => {
    const hero = Dungeon.hero as Hero
    const pick = new Pickaxe()
    const rat = new Rat()
    rat.HP = 1
    pick.proc(hero, rat, 10)
    expect(pick.bloodStained).toBe(false)
  })

  it('keeps its blood through a save', () => {
    const pick = new Pickaxe()
    pick.bloodStained = true
    const bundle = new Bundle()
    pick.storeInBundle(bundle)

    const again = new Pickaxe()
    again.restoreFromBundle(bundle)
    expect(again.bloodStained).toBe(true)
  })

  it.each([9, 16])('finds no vein outside the caves (depth %i)', (depth) => {
    const hero = Dungeon.hero as Hero
    Dungeon.depth = depth
    const warn = vi.spyOn(GLog, 'w')
    const busy = vi.spyOn(hero, 'busy')

    // A vein right beside him, so only the depth stops him swinging.
    Dungeon.level.map[hero.pos + 1] = Terrain.WALL_DECO
    new Pickaxe().execute(hero, Pickaxe.AC_MINE)

    expect(warn).toHaveBeenCalledWith('There is no dark gold vein near you to mine')
    // He never swings.
    expect(busy).not.toHaveBeenCalled()
    warn.mockRestore()
  })

  it('swings at a vein beside him in the caves', () => {
    const hero = Dungeon.hero as Hero
    const warn = vi.spyOn(GLog, 'w')
    const busy = vi.spyOn(hero, 'busy')

    // A vein, to his side. The ore itself comes from the swing's animation
    // callback, which needs a sprite: that half is checked in the browser.
    Dungeon.level.map[hero.pos + 1] = Terrain.WALL_DECO
    new Pickaxe().execute(hero, Pickaxe.AC_MINE)

    expect(busy).toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
    warn.mockRestore()
  })
})

describe('reforging', () => {
  beforeEach(() => {
    newGame(14)
  })

  function known<T extends { identify(): unknown }>(item: T): T {
    item.identify()
    return item
  }

  it('refuses a pair he cannot work', () => {
    const a = known(new ClothArmor())
    expect(Blacksmith.verify(a, a)).toBe('Select 2 different items, not the same item twice!')
    expect(Blacksmith.verify(a, known(new LeatherArmor()))).toBe('Select 2 items of the same type!')
    expect(Blacksmith.verify(a, new ClothArmor())).toBe(
      "I need to know what I'm working with, identify them first!",
    )

    const cursed = known(new ClothArmor())
    cursed.cursed = true
    expect(Blacksmith.verify(a, cursed)).toBe("I don't work with cursed items!")

    const junk = known(new ClothArmor())
    junk.degradeBy(1)
    expect(Blacksmith.verify(a, junk)).toBe("It's a junk, the quality is too poor!")

    expect(Blacksmith.verify(a, known(new ClothArmor()))).toBeNull()
  })

  it('raises the better item a level and melts the other', () => {
    const hero = Dungeon.hero as Hero
    Blacksmith.Quest.given = Blacksmith.Quest.completed = true
    Journal.add('TROLL')

    const better = known(new ClothArmor())
    better.upgrade()
    const worse = known(new ClothArmor())
    worse.collect(hero.belongings.backpack)
    better.collect(hero.belongings.backpack)

    // Picked worse first: he still raises the better one.
    Blacksmith.upgrade(worse, better)

    expect(better.getLevel()).toBe(2)
    expect(hero.belongings.backpack.items).not.toContain(worse)
    expect(hero.belongings.backpack.items).toContain(better)
    expect(Blacksmith.Quest.reforged).toBe(true)
    expect(journalHasTroll()).toBe(false)
  })
})
