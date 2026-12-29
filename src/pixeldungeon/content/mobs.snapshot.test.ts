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
import { forName, nameOfClass, registeredNames } from '@/java/registry'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Generator } from '@/pixeldungeon/items/Generator'
import { Mob } from '@/pixeldungeon/actors/mobs/Mob'
import { StartScene } from '@/pixeldungeon/scenes/StartScene'
import { Seed } from '@/pixeldungeon/Seed'

/**
 * Every mob as play sees it -- name, numbers, text, loot, sprite, what it
 * shrugs off -- frozen from the code as ported from upstream. Moving the
 * numbers into data (content/) must leave this file unchanged.
 */

type Rec = Record<string, unknown>

const nameOf = (c: unknown): unknown =>
  typeof c === 'function' ? (nameOfClass(c as never) ?? (c as { name: string }).name) : c

function sortedNames(set: unknown): string[] | null {
  if (set === null || set === undefined) return null
  return [...(set as Iterable<unknown>)].map((c) => String(nameOf(c))).sort()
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

function attempt(fn: () => unknown): unknown {
  try {
    return fn()
  } catch (e) {
    return 'throws ' + (e as Error).message
  }
}

function describeMob(mob: Mob): Rec {
  const m = mob as unknown as Rec & Record<string, () => unknown>
  const hero = Dungeon.hero as never
  return {
    name: m.name,
    HT: m.HT,
    HP: m.HP,
    defenseSkillBase: m.defenseSkillBase,
    EXP: m.EXP,
    maxLvl: m.maxLvl,
    loot: nameOf(m.loot),
    lootChance: m.lootChance,
    baseSpeed: m.baseSpeed,
    flying: m.flying,
    hostile: m.hostile,
    state: (m.state as { constructor: { name: string } }).constructor.name,
    sprite: (m.spriteClass as unknown as { name: string } | null)?.name ?? null,
    attackSkill: attempt(() => mob.attackSkill(hero)),
    defenseSkill: attempt(() => mob.defenseSkill(hero)),
    dr: attempt(() => mob.dr()),
    damage: rollsOf(() => mob.damageRoll()),
    attackDelay: attempt(() => (mob as unknown as { attackDelay(): number }).attackDelay()),
    speed: attempt(() => mob.speed()),
    description: attempt(() => mob.description()),
    resistances: sortedNames(attempt(() => mob.resistances())),
    immunities: sortedNames(attempt(() => mob.immunities())),
  }
}

describe('every mob, as ported', () => {
  it('matches the snapshot', async () => {
    // Fixed, so the potion colours and scroll runes in loot are too.
    Seed.custom = 1
    StartScene.curClass = 'WARRIOR'
    Dungeon.visible = []
    Generator.reset()
    Dungeon.init()
    const level = Dungeon.newLevel()
    Dungeon.switchLevel(level, level.entrance)

    const all: Record<string, Rec> = {}
    for (const name of registeredNames().sort()) {
      if (!name.startsWith('com.watabou.pixeldungeon.actors.mobs.')) continue
      const ctor = forName(name)
      if (ctor === undefined) continue
      // Seeded: some pick at random as they're built (Statue's weapon).
      Random.withSeed(7, () => {
        const obj = attempt(() => new ctor()) as unknown
        if (obj instanceof Mob) {
          all[name.replace('com.watabou.pixeldungeon.actors.mobs.', '')] = describeMob(obj)
        }
      })
    }
    expect(Object.keys(all).length).toBeGreaterThan(40)
    await expect(JSON.stringify(all, null, 2) + '\n').toMatchFileSnapshot('./mobs.snapshot.json')
  })
})
