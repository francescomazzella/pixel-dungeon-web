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
// so interact() runs for real and WndWandmaker -- which extends it -- can be
// built and its choice driven. What is under test is what the quest does.
const shown: { text: string; options: string[]; wnd: unknown }[] = []
vi.mock('@/pixeldungeon/windows/WndQuest', () => ({
  WndQuest: class {
    constructor(_npc: unknown, text: string, ...options: string[]) {
      shown.push({ text, options, wnd: this })
    }
    protected onSelect(_index: number): void {}
  },
}))

import '@/pixeldungeon/registry'
import { Bundle } from '@/watabou/utils/Bundle'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Journal } from '@/pixeldungeon/Journal'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { CorpseDust } from '@/pixeldungeon/items/quest/CorpseDust'
import { PhantomFish } from '@/pixeldungeon/items/quest/PhantomFish'
import { WandOfAvalanche } from '@/pixeldungeon/items/wands/WandOfAvalanche'
import { WandOfAmok } from '@/pixeldungeon/items/wands/WandOfAmok'
import { WandOfBlink } from '@/pixeldungeon/items/wands/WandOfBlink'
import { WandOfDisintegration } from '@/pixeldungeon/items/wands/WandOfDisintegration'
import { WandOfFirebolt } from '@/pixeldungeon/items/wands/WandOfFirebolt'
import { WandOfLightning } from '@/pixeldungeon/items/wands/WandOfLightning'
import { WandOfPoison } from '@/pixeldungeon/items/wands/WandOfPoison'
import { WandOfReach } from '@/pixeldungeon/items/wands/WandOfReach'
import { WandOfRegrowth } from '@/pixeldungeon/items/wands/WandOfRegrowth'
import { WandOfSlowness } from '@/pixeldungeon/items/wands/WandOfSlowness'
import { Level } from '@/pixeldungeon/levels/Level'
import { PrisonLevel } from '@/pixeldungeon/levels/PrisonLevel'
import type { Room } from '@/pixeldungeon/levels/Room'
import { Terrain } from '@/pixeldungeon/levels/Terrain'
import { Rotberry, Seed as RotberrySeed } from '@/pixeldungeon/plants/Rotberry'
import { WndWandmaker } from '@/pixeldungeon/windows/WndWandmaker'
import { Wandmaker } from './Wandmaker'

type QuestType = 'BERRY' | 'DUST' | 'FISH'

const BATTLE = [WandOfAvalanche, WandOfDisintegration, WandOfFirebolt, WandOfLightning, WandOfPoison]
const NON_BATTLE = [WandOfAmok, WandOfBlink, WandOfRegrowth, WandOfSlowness, WandOfReach]

function newGame(depth: number): Hero {
  Actor.clear()
  Journal.reset()
  Wandmaker.Quest.reset()
  shown.length = 0

  Dungeon.depth = depth
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)

  const hero = new Hero()
  Dungeon.hero = hero

  const level = new PrisonLevel()
  // Built as Dungeon.newLevel builds it, with no current level: Level.drop
  // would otherwise consult the previous floor's static pit map.
  Dungeon.level = null as unknown as Level
  level.create()
  Dungeon.level = level

  hero.pos = level.entrance
  Actor.add(hero)
  return hero
}

function questState(): Bundle {
  const bundle = new Bundle()
  Wandmaker.Quest.storeInBundle(bundle)
  return bundle.getBundle('wandmaker')
}

function wandmakerOnLevel(): Wandmaker | undefined {
  return [...Dungeon.level.mobs].find((m) => m instanceof Wandmaker) as Wandmaker | undefined
}

/** Depth 9 rolls Random.Int(1), so the level's own createMobs always spawns him. */
function spawnWandmaker(type: QuestType): Wandmaker {
  for (let n = 0; n < 200; n++) {
    newGame(9)
    const npc = wandmakerOnLevel()
    if (npc !== undefined && questState().getString('type') === type) {
      return npc
    }
  }
  throw new Error(`no ${type} wandmaker in 200 games`)
}

describe('the old wandmaker', () => {
  beforeEach(() => {
    Wandmaker.Quest.reset()
  })

  it('is never on the first prison floor', () => {
    for (let n = 0; n < 30; n++) {
      newGame(6)
      expect(wandmakerOnLevel()).toBeUndefined()
    }
  })

  it('always stands in the entrance room of the fourth, off the stairs and the sign', () => {
    newGame(9)
    const npc = wandmakerOnLevel()
    expect(npc).toBeDefined()

    const room = (Dungeon.level as unknown as { roomEntrance: Room }).roomEntrance
    expect(room.insideCell(npc?.pos ?? -1)).toBe(true)
    const terrain = Dungeon.level.map[npc?.pos ?? 0]
    expect(terrain).not.toBe(Terrain.ENTRANCE)
    expect(terrain).not.toBe(Terrain.SIGN)
  })

  it.each([
    ['sign', Terrain.SIGN],
    ['stairs', Terrain.ENTRANCE],
  ])('never stands on the %s', (_name, terrain) => {
    newGame(9)
    const level = Dungeon.level
    const room = (level as unknown as { roomEntrance: Room }).roomEntrance

    // Every cell of the room but one is the forbidden terrain: he must take
    // that one. It must not already be the stairs or the sign itself, or no
    // cell would be left for him and his own search would never end.
    let free: number
    do {
      free = room.random()
    } while (level.map[free] === Terrain.ENTRANCE || level.map[free] === Terrain.SIGN)
    for (let c = 0; c < Level.LENGTH; c++) {
      if (room.insideCell(c) && c !== free) {
        level.map[c] = terrain
      }
    }

    for (let n = 0; n < 10; n++) {
      Wandmaker.Quest.reset()
      Wandmaker.Quest.spawn(level, room)
      const placed = [...level.mobs].filter((m) => m instanceof Wandmaker).at(-1)
      expect(placed?.pos).toBe(free)
      if (placed !== undefined) {
        level.mobs.delete(placed)
        Actor.freeCell(placed.pos)
      }
    }
  })

  it('offers one battle wand and one other, both upgraded', () => {
    for (let n = 0; n < 20; n++) {
      newGame(9)
      const { wand1, wand2 } = Wandmaker.Quest
      expect(BATTLE.some((cls) => wand1 instanceof cls)).toBe(true)
      expect(NON_BATTLE.some((cls) => wand2 instanceof cls)).toBe(true)
      expect(wand1?.getLevel()).toBeGreaterThanOrEqual(1)
      expect(wand2?.getLevel()).toBeGreaterThanOrEqual(1)
    }
  })

  it('cannot be hurt', () => {
    const npc = spawnWandmaker('BERRY')
    npc.damage(1000, null)
    expect(npc.HP).toBe(1)
  })

  it('never sets the fish quest on a floor more than a sixteenth water', () => {
    newGame(9)
    const level = Dungeon.level
    const room = (level as unknown as { roomEntrance: Room }).roomEntrance
    Level.water.fill(true)

    const types = new Set<string>()
    for (let n = 0; n < 60; n++) {
      Wandmaker.Quest.reset()
      Wandmaker.Quest.spawn(level, room)
      types.add(questState().getString('type'))
    }
    expect(types.has('FISH')).toBe(false)
    expect(types).toEqual(new Set(['BERRY', 'DUST']))
  })

  it('round-trips the quest through a save', () => {
    spawnWandmaker('DUST')
    const wand1 = Wandmaker.Quest.wand1?.getName()

    const bundle = new Bundle()
    Wandmaker.Quest.storeInBundle(bundle)
    Wandmaker.Quest.reset()
    Wandmaker.Quest.restoreFromBundle(Bundle.read(Bundle.write(bundle)) as Bundle)

    expect(questState().getString('type')).toBe('DUST')
    expect(Wandmaker.Quest.wand1?.getName()).toBe(wand1)
  })
})

describe('the quests', () => {
  it('plants the rotberry only once asked', () => {
    const npc = spawnWandmaker('BERRY')
    const rotberries = () => Dungeon.level.plants.values().filter((p) => p instanceof Rotberry).length

    const before = rotberries()
    npc.interact()
    expect(rotberries()).toBe(before + 1)
    expect(Wandmaker.Quest.isGiven()).toBe(true)
    expect(Journal.records.some((r) => r.feature === 'WANDMAKER')).toBe(true)

    // Asking again without the seed only reminds -- and plants nothing more.
    npc.interact()
    expect(rotberries()).toBe(before + 1)
    expect(shown.at(-1)?.text).toContain('Any luck with a _Rotberry seed_')
  })

  it('hides corpse dust in a bone pile', () => {
    const npc = spawnWandmaker('DUST')
    npc.interact()

    const heaps = Dungeon.level.heaps.values().filter((h) => h.items.some((i) => i instanceof CorpseDust))
    expect(heaps.length).toBe(1)
    expect(heaps[0]?.type).toBe('SKELETON')
  })

  it('hides the phantom fish in the water, out of sight', () => {
    const npc = spawnWandmaker('FISH')
    npc.interact()

    const heaps = Dungeon.level.heaps.values().filter((h) => h.items.some((i) => i instanceof PhantomFish))
    expect(heaps.length).toBe(1)
    const heap = heaps[0]
    if (heap !== undefined && Level.water[heap.pos]) {
      expect(heap.type).toBe('HIDDEN')
    }
  })

  it('pays with the chosen wand, takes the ingredient, and is gone', () => {
    const npc = spawnWandmaker('BERRY')
    const hero = Dungeon.hero as Hero
    npc.interact()

    const seed = new RotberrySeed()
    seed.collect(hero.belongings.backpack)
    const wand2 = Wandmaker.Quest.wand2

    npc.interact()
    const wnd = shown.at(-1)?.wnd
    expect(wnd).toBeInstanceOf(WndWandmaker)
    expect(shown.at(-1)?.options).toEqual(['Battle wand', 'Non-battle wand'])

    ;(wnd as unknown as { onSelect(i: number): void }).onSelect(1)

    expect(hero.belongings.getItem(RotberrySeed)).toBeNull()
    expect(hero.belongings.backpack.items).toContain(wand2)
    // The reward comes identified.
    expect(wand2?.isIdentified()).toBe(true)
    expect(Dungeon.level.mobs.has(npc)).toBe(false)
    expect(Wandmaker.Quest.wand1).toBeNull()
    expect(Journal.records.some((r) => r.feature === 'WANDMAKER')).toBe(false)
  })
})
