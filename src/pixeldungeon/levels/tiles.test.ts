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

import { describe, expect, it } from 'vitest'
import '@/pixeldungeon/registry'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { SewerLevel } from './SewerLevel'
import { Terrain } from './Terrain'

/** What the examine tool calls a tile, and what it says about it. */
describe('tile names', () => {
  const level = new SewerLevel()

  it('names the ordinary tiles', () => {
    expect(level.tileName(Terrain.EMPTY)).toBe('Floor')
    expect(level.tileName(Terrain.DOOR)).toBe('Closed door')
    expect(level.tileName(Terrain.EXIT)).toBe('Depth exit')
  })

  it('does not give away secrets', () => {
    expect(level.tileName(Terrain.SECRET_DOOR)).toBe('Wall')
    expect(level.tileName(Terrain.SECRET_FIRE_TRAP)).toBe('Floor')
  })

  it("folds every water variant into the level's own water name", () => {
    expect(level.tileName(Terrain.WATER)).toBe('Murky water')
    expect(level.tileName(Terrain.WATER_TILES + 5)).toBe('Murky water')
  })

  it('reads every chasm variant as a chasm', () => {
    for (const tile of [
      Terrain.CHASM,
      Terrain.CHASM_FLOOR,
      Terrain.CHASM_FLOOR_SP,
      Terrain.CHASM_WALL,
      Terrain.CHASM_WATER,
    ]) {
      expect(level.tileName(tile)).toBe('Chasm')
      expect(level.tileDesc(tile)).toBe("You can't see the bottom.")
    }
  })

  it('falls back for a tile id no case covers', () => {
    // 47 is the one id below WATER_TILES that is neither named nor a pit.
    expect(level.tileName(47)).toBe('???')
  })
})

describe('tile descriptions', () => {
  const level = new SewerLevel()

  it("uses the Sewers' own text where it has one", () => {
    expect(level.tileDesc(Terrain.EMPTY_DECO)).toBe('Wet yellowish moss covers the floor.')
  })

  it('falls back to the common text otherwise', () => {
    expect(level.tileDesc(Terrain.ENTRANCE)).toBe('Stairs lead up to the upper depth.')
    expect(level.tileDesc(Terrain.WATER_TILES + 3)).toBe(level.tileDesc(Terrain.WATER))
  })

  it('says nothing about plain floor', () => {
    expect(level.tileDesc(Terrain.EMPTY)).toBe('')
  })
})

describe('Hero.className', () => {
  it('uses the class title, then the subclass once chosen', () => {
    const hero = new Hero()
    HeroClasses.initHero('WARRIOR', hero)
    expect(hero.className()).toBe('warrior')

    hero.subClass = 'GLADIATOR'
    expect(hero.className()).toBe('gladiator')
  })
})
