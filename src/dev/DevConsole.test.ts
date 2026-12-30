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
import { Content } from '@/pixeldungeon/content/Content'
import { resolve, runCommand } from './DevConsole'

const hooks = { newLevel: vi.fn() }

describe('the dev console', () => {
  it('resolves short names to ids', () => {
    expect(resolve('Sword', Content.itemIds())).toBe('items.weapon.melee.Sword')
    expect(resolve('potionofhealing', Content.itemIds())).toBe('items.potions.PotionOfHealing')
    expect(resolve('Gnoll', Content.mobIds())).toBe('Gnoll')
    expect(resolve('Larva', Content.mobIds())).toBe('Yog.Larva')
    expect(resolve('wisp', ['Rat', 'wisps:Wisp'])).toBe('wisps:Wisp')
    expect(resolve('Nope', Content.mobIds())).toEqual({ problem: 'no "Nope" (find nope lists close ones)' })
  })

  it('says when a short name could be more than one', () => {
    expect(resolve('Seed', ['plants.A.Seed', 'plants.B.Seed'])).toEqual({
      problem: '"Seed" could be plants.A.Seed, plants.B.Seed',
    })
  })

  it('lists its commands, and finds ids', async () => {
    expect(await runCommand('help', hooks)).toMatch(/^spawn <mob>/)
    expect(await runCommand('find healing', hooks)).toBe('item items.potions.PotionOfHealing')
    expect(await runCommand('frobnicate', hooks)).toBe('no command "frobnicate" (help lists them)')
  })

  it('needs a game for what changes one', async () => {
    expect(await runCommand('spawn Gnoll', hooks)).toBe('start a game first')
    expect(await runCommand('give Sword', hooks)).toBe('start a game first')
    expect(await runCommand('depth 30', hooks)).toBe('depth takes 1-26')
    expect(await runCommand('depth 3', hooks)).toBe('start a game first')
    expect(hooks.newLevel).not.toHaveBeenCalled()
  })

  it('says when there are no dev mods to reload', async () => {
    expect(await runCommand('reload', hooks)).toMatch(/^no dev mods/)
  })
})
