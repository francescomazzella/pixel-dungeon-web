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

import { afterEach, describe, expect, it, vi } from 'vitest'
import '@/pixeldungeon/registry'
import { Random } from '@/watabou/utils/Random'
import { Bestiary } from '@/pixeldungeon/actors/mobs/Bestiary'
import { Gnoll } from '@/pixeldungeon/actors/mobs/Gnoll'
import { Rat } from '@/pixeldungeon/actors/mobs/Rat'
import { Larva } from '@/pixeldungeon/actors/mobs/Yog'
import { Generator } from '@/pixeldungeon/items/Generator'
import { Honeypot } from '@/pixeldungeon/items/Honeypot'
import { Content } from './Content'

afterEach(() => {
  Content.reset()
  Generator.reset()
})

describe('Content', () => {
  it('lays a mob over upstream, keeping what it does not name', () => {
    Content.layerMobs({ Gnoll: { hp: 99, name: 'gnoll champion' } })
    const gnoll = new Gnoll()
    expect(gnoll.HT).toBe(99)
    expect(gnoll.name).toBe('gnoll champion')
    expect(gnoll.attackSkill(gnoll)).toBe(11)
    Content.reset()
    expect(new Gnoll().HT).toBe(12)
  })

  it('finds mob classes by id, inner ones too', () => {
    expect(Content.mobClass('Rat')).toBe(Rat)
    expect(Content.mobClass('Yog.Larva')).toBe(Larva)
    expect(() => Content.mobClass('Nobody')).toThrow(/isn't loaded/)
    expect(() => Content.mob('Nobody')).toThrow(/No mob named/)
  })

  it('spawns from a layered table, and back from upstream after reset', () => {
    Content.layerSpawns({ depths: { 1: [[1, 'Gnoll']] } })
    expect(Bestiary.mob(1)).toBeInstanceOf(Gnoll)
    expect(Bestiary.mob(2)).toBeDefined() // depth 2 untouched
    Content.reset()
    expect(Bestiary.mob(1)).toBeInstanceOf(Rat)
  })

  it('rolls loot from a layered row, rebuilding what it built before', () => {
    expect(Random.withSeed(1, () => Generator.random('MISC'))).toBeDefined()
    Content.layerLoot({ MISC: { items: [[1, 'items.Honeypot']] } })
    for (let i = 0; i < 10; i++) {
      expect(Generator.random('MISC')).toBeInstanceOf(Honeypot)
    }
  })

  it('counts every change, so caches know to rebuild', () => {
    const before = Content.version
    Content.layerMobs({})
    Content.layerSpawns({})
    Content.layerLoot({})
    Content.reset()
    expect(Content.version).toBe(before + 4)
  })

  it('resolves a class list once per list', () => {
    const ids = ['actors.buffs.Poison', 'actors.blobs.ToxicGas'] as const
    const set = Content.classSet(ids)
    expect(set.size).toBe(2)
    expect(Content.classSet(ids)).toBe(set)
    vi.restoreAllMocks()
  })
})
