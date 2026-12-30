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

// Code mods: what they may name, what they add, and what saves keep.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import '@/pixeldungeon/registry'
import { forName } from '@/java/registry'
import { resetFilesForTests } from '@/java/files'
import { Bundle } from '@/watabou/utils/Bundle'
import { Bestiary } from '@/pixeldungeon/actors/mobs/Bestiary'
import type { Mob } from '@/pixeldungeon/actors/mobs/Mob'
import { Generator } from '@/pixeldungeon/items/Generator'
import { Content } from './Content'
import type { ModApi } from './ModApi'
import { type CodeModule, ModError, Mods } from './Mods'

/** A code mod: a mob that grows each time it is hit. */
function wisps(register: (api: ModApi) => void = registerWisp): CodeModule {
  return {
    mod: {
      id: 'wisps',
      name: 'Wisps',
      mobs: { 'wisps:Wisp': { name: 'wisp', hp: 6, sprite: 'sprites.BatSprite', damage: [1, 2] } },
      spawns: { depths: { 2: [[1, 'wisps:Wisp']] } },
    },
    register,
  }
}

function registerWisp(api: ModApi): void {
  class Wisp extends api.classes.Mob {
    public grown = 0
    constructor() {
      super()
      ;(this as unknown as { useDef(id: string): void }).useDef('wisps:Wisp')
    }
    public override damage(dmg: number, src: unknown): void {
      super.damage(dmg, src)
      this.grown++
      this.HT++
    }
  }
  api.registerClass('wisps:Wisp', Wisp)
}

let loaded: CodeModule
const realLoader = Mods.loadModule

beforeEach(() => {
  resetFilesForTests()
  loaded = wisps()
  Mods.loadModule = vi.fn(async () => loaded)
})

afterEach(() => {
  Mods.loadModule = realLoader
  Content.reset()
  Generator.reset()
  Mods.resetForTests()
})

describe('code mods', () => {
  it('install, keeping their source, marked as code', async () => {
    const mod = await Mods.installCode('/* source */')
    expect(mod.id).toBe('wisps')
    expect(Mods.runsCode(mod)).toBe(true)
    expect(Mods.installed()[0].mod.script).toBe('/* source */')
  })

  it('add a mob of their own class, which spawns, fights by its code and comes back from a save', async () => {
    await Mods.installCode('/* source */')
    await Mods.applyInstalled()
    const cls = forName('wisps:Wisp')
    expect(cls).toBeDefined()
    expect(Content.mobClass('wisps:Wisp')).toBe(cls)

    const wisp = Bestiary.mob(2) as Mob & { grown: number }
    expect(wisp).toBeInstanceOf(cls!)
    expect(wisp.name).toBe('wisp')
    expect(wisp.HT).toBe(6)
    wisp.damage(1, wisp)
    expect([wisp.grown, wisp.HT]).toEqual([1, 7])

    const bundle = new Bundle()
    bundle.put('mob', wisp)
    const back = Bundle.read(Bundle.write(bundle))!.get('mob')
    expect(back).toBeInstanceOf(cls!)
  })

  it('may only name classes in their own namespace', async () => {
    loaded = wisps((api) => api.registerClass('Rat', class {}))
    await expect(Mods.installCode('x')).rejects.toThrow(/can only name classes "wisps:..."/)
    expect(Mods.installed()).toEqual([])
  })

  it('must say who they are', async () => {
    loaded = { register: () => {} }
    await expect(Mods.installCode('x')).rejects.toThrow(ModError)
    await expect(Mods.installCode('x')).rejects.toThrow(/must export `mod`/)
  })

  it('that do not load are refused, saying why', async () => {
    Mods.loadModule = vi.fn(async () => {
      throw new SyntaxError('Unexpected token')
    })
    await expect(Mods.installCode('x')).rejects.toThrow(/does not load: Unexpected token/)
  })

  it('cannot come in as JSON', () => {
    const json = JSON.stringify({
      format: 'pixel-dungeon-web-mod',
      id: 'sneaky',
      name: 'Sneaky',
      script: 'alert(1)',
    })
    expect(() => Mods.install(json)).toThrow(/installed from its .js file/)
  })

  it('run their code only when applied, not when the game merely lists them', async () => {
    await Mods.installCode('x')
    const calls = vi.mocked(Mods.loadModule).mock.calls.length
    Mods.installed()
    expect(vi.mocked(Mods.loadModule).mock.calls.length).toBe(calls)
  })
})
