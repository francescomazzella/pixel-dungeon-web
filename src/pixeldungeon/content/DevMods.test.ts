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

// Dev mods: applied without installing, re-applied from the start on a save.

import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import '@/pixeldungeon/registry'
import { forName } from '@/java/registry'
import { resetFilesForTests } from '@/java/files'
import type { Mob } from '@/pixeldungeon/actors/mobs/Mob'
import { Generator } from '@/pixeldungeon/items/Generator'
import { Content } from './Content'
import { DevMods } from './DevMods'
import { type CodeModule, Mods } from './Mods'

const files = new Map<string, string>()
const realRead = DevMods.read
const realLoader = Mods.loadModule
const gnolls = (hp: number): string =>
  JSON.stringify({ format: 'pixel-dungeon-web-mod', id: 'g', name: 'G', mobs: { Gnoll: { hp } } })
const gnollHT = (): number => new (Content.mobClass<new () => Mob>('Gnoll'))().HT

beforeEach(() => {
  resetFilesForTests()
  DevMods.read = async (file) => {
    const text = files.get(file)
    if (text === undefined) {
      throw new Error(`no mod file "${file}"`)
    }
    return text
  }
})

afterEach(() => {
  DevMods.read = realRead
  Mods.loadModule = realLoader
  files.clear()
  Content.reset()
  Generator.reset()
  Mods.resetForTests()
})

describe('dev mods', () => {
  it('come from ?devmods=', () => {
    expect(DevMods.filesIn('?devmods=a.json, b.js,&seed=3')).toEqual(['a.json', 'b.js'])
    expect(DevMods.filesIn('?seed=3')).toEqual([])
  })

  it('apply without being installed, and a save re-applies them from the start', async () => {
    files.set('g.json', gnolls(30))
    expect(await DevMods.start(['g.json'], true)).toEqual([])
    expect(gnollHT()).toBe(30)
    expect(Mods.installed()).toEqual([])
    expect(Mods.active()).toEqual([]) // nor recorded in saves

    files.set('g.json', JSON.stringify({ format: 'pixel-dungeon-web-mod', id: 'g', name: 'G' }))
    expect(await DevMods.reload()).toEqual([])
    expect(gnollHT()).toBe(12) // the game's own again, not 30 left over
  })

  it('go over the installed mods', async () => {
    Mods.install(
      JSON.stringify({
        format: 'pixel-dungeon-web-mod',
        id: 'i',
        name: 'I',
        mobs: { Gnoll: { hp: 20, name: 'big gnoll' } },
      }),
    )
    files.set('g.json', gnolls(40))
    await DevMods.start(['g.json'], true)
    await DevMods.reload()
    const gnoll = new (Content.mobClass<new () => Mob>('Gnoll'))()
    expect([gnoll.HT, gnoll.name]).toEqual([40, 'big gnoll'])
  })

  it('say what is wrong with a file, and still apply the rest', async () => {
    files.set(
      'bad.json',
      JSON.stringify({ format: 'pixel-dungeon-web-mod', id: 'b', name: 'B', mobs: { Gnoll: { hpp: 1 } } }),
    )
    files.set('g.json', gnolls(30))
    const problems = await DevMods.start(['missing.json', 'bad.json', 'g.json'], true)
    expect(problems).toEqual([
      'missing.json: no mod file "missing.json"',
      'bad.json: Mod "b": mobs.Gnoll has no "hpp" (did you mean "hp"?)',
    ])
    expect(gnollHT()).toBe(30)
  })

  it('reload a code mod, whose new class takes over its name', async () => {
    const version = (n: number): CodeModule => ({
      mod: { id: 'w', name: 'W', mobs: { 'w:Wisp': { name: 'wisp', hp: 5, sprite: 'sprites.BatSprite' } } },
      register(api) {
        api.registerClass(
          'w:Wisp',
          class extends api.classes.Mob {
            public readonly version = n
          },
        )
      },
    })
    let current = version(1)
    Mods.loadModule = async () => current
    files.set('w.js', '/* w */')
    await DevMods.start(['w.js'], true)
    expect((new (forName('w:Wisp')!)() as { version: number }).version).toBe(1)
    current = version(2)
    expect(await DevMods.reload()).toEqual([])
    expect((new (forName('w:Wisp')!)() as { version: number }).version).toBe(2)
  })
})
