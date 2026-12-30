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

// The example mods in examples/mods, held to the mod API. A file of its
// own: a code mod's classes stay registered for the page's life, so they
// must not meet the stand-ins in codeMods.test.ts.

import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import '@/pixeldungeon/registry'
import { resetFilesForTests } from '@/java/files'
import type { Mob } from '@/pixeldungeon/actors/mobs/Mob'
import { Generator } from '@/pixeldungeon/items/Generator'
import { Content } from './Content'
import { type CodeModule, Mods } from './Mods'

const realLoader = Mods.loadModule

beforeEach(() => {
  resetFilesForTests()
})

afterEach(() => {
  Mods.loadModule = realLoader
  Content.reset()
  Generator.reset()
  Mods.resetForTests()
})

describe('the example mods (examples/mods)', () => {
  it('wisps.js installs and adds its wisp', async () => {
    const path = '../../../examples/mods/wisps.js'
    Mods.loadModule = async () => (await import(/* @vite-ignore */ path)) as CodeModule
    await Mods.installCode('/* examples/mods/wisps.js */')
    await Mods.applyInstalled()
    const wisp = new (Content.mobClass<new () => Mob>('wisps:Wisp'))()
    expect(wisp.name).toBe('wisp')
    const ht = wisp.HT
    wisp.damage(1, wisp)
    expect(wisp.HT).toBe(ht + 2)
  })

  it('tough-gnolls.json installs and toughens the gnolls', async () => {
    const { readFileSync } = await import('node:fs')
    Mods.install(readFileSync('examples/mods/tough-gnolls.json', 'utf8'))
    await Mods.applyInstalled()
    const gnoll = new (Content.mobClass<new () => Mob>('Gnoll'))()
    expect(gnoll.HT).toBe(24)
  })
})
