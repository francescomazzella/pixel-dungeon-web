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

import { describe, expect, it, vi } from 'vitest'
import '@/pixeldungeon/registry'
import { forName, registeredNames } from '@/java/registry'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Generator } from '@/pixeldungeon/items/Generator'
import { Item } from '@/pixeldungeon/items/Item'
import { StartScene } from '@/pixeldungeon/scenes/StartScene'
import { Seed } from '@/pixeldungeon/Seed'

/**
 * Every item as play sees it -- name, picture, text, price, flags, stats --
 * frozen from the code as ported from upstream. Moving the numbers and text
 * into data (content/) must leave this file unchanged.
 */

type Rec = Record<string, unknown>

function attempt(fn: () => unknown): unknown {
  try {
    return fn()
  } catch (e) {
    return 'throws ' + (e as Error).message
  }
}

/** The Random calls a function makes: method and arguments. */
function rollsOf(fn: () => unknown): string[] {
  const calls: string[] = []
  const spies = (['NormalIntRange', 'IntRange', 'Int', 'IntBetween'] as const).map((m) =>
    vi.spyOn(Random, m).mockImplementation(((...args: number[]) => {
      calls.push(`${m}(${args.join(',')})`)
      return args[0] ?? 0
    }) as never),
  )
  try {
    fn()
  } catch (e) {
    calls.push('throws ' + (e as Error).message)
  } finally {
    spies.forEach((s) => s.mockRestore())
  }
  return calls
}

const FIELDS = [
  'name',
  'image',
  'stackable',
  'unique',
  'defaultAction',
  'quantity',
  'levelKnown',
  'cursedKnown',
  'cursed',
]
const STATS = [
  'tier',
  'STR',
  'ACU',
  'DLY',
  'hitChars',
  'energy',
  'message',
  'size',
  'mode',
  'inventoryTitle',
  'depth',
]
const METHODS = [
  'trueName',
  'toString',
  'desc',
  'info',
  'price',
  'isUpgradable',
  'isIdentified',
  'min',
  'max',
  'typicalSTR',
  'DR',
  'typicalDR',
  'getImage',
  'status',
  'actions',
]

function describeItem(item: Item): Rec {
  const it = item as unknown as Rec & Record<string, (...a: unknown[]) => unknown>
  const rec: Rec = {}
  for (const f of [...FIELDS, ...STATS]) {
    if (f in it && typeof it[f] !== 'function') rec[f] = it[f]
  }
  for (const m of METHODS) {
    if (typeof it[m] === 'function') {
      rec[m] = attempt(() => (m === 'actions' ? it[m](Dungeon.hero) : it[m]()))
    }
  }
  if (typeof it.damageRoll === 'function') rec.damageRoll = rollsOf(() => it.damageRoll(Dungeon.hero))
  return rec
}

describe('every item, as ported', () => {
  it('matches the snapshot', async () => {
    // Fixed, so the potion colours and scroll runes are too.
    Seed.custom = 1
    StartScene.curClass = 'WARRIOR'
    Dungeon.visible = []
    Generator.reset()
    Dungeon.init()
    const level = Dungeon.newLevel()
    Dungeon.switchLevel(level, level.entrance)

    const all: Record<string, Rec> = {}
    for (const name of registeredNames().sort()) {
      const ctor = forName(name)
      if (ctor === undefined) continue
      Random.withSeed(7, () => {
        const obj = attempt(() => new ctor()) as unknown
        if (obj instanceof Item) {
          all[name.replace('com.watabou.pixeldungeon.', '')] = Random.withSeed(7, () => describeItem(obj))
        }
      })
    }
    expect(Object.keys(all).length).toBeGreaterThan(100)
    await expect(JSON.stringify(all, null, 2) + '\n').toMatchFileSnapshot('./items.snapshot.json')
  })
})
