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
import { Mob } from '@/pixeldungeon/actors/mobs/Mob'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Bestiary } from '@/pixeldungeon/actors/mobs/Bestiary'
import { Generator, CATEGORIES } from '@/pixeldungeon/items/Generator'
import { Seed } from '@/pixeldungeon/Seed'
import { StartScene } from '@/pixeldungeon/scenes/StartScene'

/**
 * What the spawn and loot tables do, frozen from the code as ported: for each
 * depth and category, the weights a roll sees and what each outcome makes.
 * Moving the tables into data (content/) must leave this file unchanged.
 */

/** A class's upstream name, short. */
const named = (o: object): string =>
  (nameOfClass(o.constructor as never) ?? o.constructor.name).replace('com.watabou.pixeldungeon.', '')

/** Runs `fn` with `Random.chances` answering `pick`, and the weights it was shown. */
function withPick<T>(pick: number, fn: () => T): { weights: number[][]; result: T | string } {
  const weights: number[][] = []
  const spy = vi.spyOn(Random, 'chances').mockImplementation((w: readonly number[]) => {
    weights.push([...w])
    return Math.min(pick, w.length - 1)
  })
  try {
    return { weights, result: fn() }
  } catch (e) {
    return { weights, result: 'throws ' + (e as Error).message }
  } finally {
    spy.mockRestore()
  }
}

describe('the spawn and loot tables, as ported', () => {
  it('match the snapshot', async () => {
    Seed.custom = 1
    StartScene.curClass = 'WARRIOR'
    Dungeon.visible = []
    Generator.reset()
    Dungeon.init()
    const level = Dungeon.newLevel()
    Dungeon.switchLevel(level, level.entrance)

    const out: Record<string, unknown> = {}

    const spawns: Record<string, unknown> = {}
    for (let depth = 1; depth <= 30; depth++) {
      const first = withPick(0, () => named(Bestiary.mob(depth)))
      const n = first.weights[0]?.length ?? 1
      const picks = []
      for (let k = 0; k < n; k++) picks.push(withPick(k, () => named(Bestiary.mob(depth))).result)
      spawns[depth] = { weights: first.weights[0], picks }
    }
    out.spawns = spawns

    // Rare variants: a roll of 0 on Random.Int(30) turns each base mob.
    const rare: Record<string, string> = {}
    for (let depth = 1; depth <= 26; depth++) {
      const n = withPick(0, () => Bestiary.mob(depth)).weights[0]?.length ?? 1
      for (let k = 0; k < n; k++) {
        const intSpy = vi.spyOn(Random, 'Int').mockImplementation(() => 0)
        const r = withPick(k, () => named(Bestiary.mutable(depth)))
        intSpy.mockRestore()
        const base = withPick(k, () => named(Bestiary.mob(depth))).result as string
        if (r.result !== base) rare[base] = r.result as string
      }
    }
    out.rare = rare

    const bosses: Record<string, boolean> = {}
    for (const name of registeredNames().sort()) {
      if (!name.startsWith('com.watabou.pixeldungeon.actors.mobs.')) continue
      const ctor = forName(name)
      const mob = ctor === undefined ? null : Random.withSeed(7, () => new ctor())
      if (mob instanceof Mob) bosses[named(mob)] = Bestiary.isBoss(mob)
    }
    out.bosses = bosses

    const loot: Record<string, unknown> = {}
    for (const cat of CATEGORIES) {
      Generator.reset()
      const first = withPick(0, () => named(Generator.random(cat)))
      // WEAPON and ARMOR roll twice and keep one; the first list is the table.
      const n = first.weights[0]?.length ?? 1
      const picks = []
      for (let k = 0; k < n; k++) {
        Generator.reset()
        // Only the item made, not which of the two strength-rolled ones won.
        picks.push(
          withPick(k, () => {
            const item = Generator.random(cat)
            return [named(item), Generator.order(item)]
          }).result,
        )
      }
      loot[cat] = { weights: first.weights[0], picks }
    }
    Generator.reset()
    loot.categories = withPick(0, () => Generator.random()).weights[0]
    out.loot = loot

    await expect(JSON.stringify(out, null, 2) + '\n').toMatchFileSnapshot('./tables.snapshot.json')
  })
})
