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

import { HERO_CLASS_DEFS, SUBCLASS_DEFS } from './heroes'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import '@/pixeldungeon/registry'
import { Badges } from '@/pixeldungeon/Badges'
import { ResultDescriptions } from '@/pixeldungeon/ResultDescriptions'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { Strings, text } from './Strings'

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return sources(path)
    return name.endsWith('.ts') && !name.endsWith('.test.ts') ? [path] : []
  })
}

afterEach(() => {
  Strings.reset()
})

describe('the game text', () => {
  it('has every key the code reads, and reads every key it has', () => {
    const missing: string[] = []
    const read = new Set<string>()
    for (const file of sources('src')) {
      for (const m of readFileSync(file, 'utf8').matchAll(/\btext\(\s*'([^']+)',?\s*\)/g)) {
        read.add(m[1])
        if (!Strings.has(m[1])) missing.push(`${file}: ${m[1]}`)
      }
    }
    // The hero classes name theirs in data (content/heroes.ts).
    const named = [
      ...Object.values(HERO_CLASS_DEFS).flatMap((c) => [c.title, ...c.perks, c.unlockText ?? '']),
      ...Object.values(SUBCLASS_DEFS).flatMap((c) => [c.title, c.desc]),
    ]
    for (const key of named.filter((k) => /^[a-zA-Z]+\.[\w.]+$/.test(k))) {
      read.add(key)
      if (!Strings.has(key)) missing.push(`content/heroes.ts: ${key}`)
    }
    expect(missing).toEqual([])
    // Badges read theirs by name: 'Badges.' + badge.
    const unread = Strings.keys().filter((k) => !read.has(k) && !k.startsWith('Badges.'))
    expect(unread).toEqual([])
  })

  it('is read when shown, so a mod reaches the tables too', () => {
    Strings.layer({
      'Badges.MONSTERS_SLAIN_1': 'dix ennemis tués',
      'ResultDescriptions.MOB': 'Tué par %s au niveau %d',
      'actors.hero.HeroClass.HeroClasses.WAR_PERKS.0': 'Les guerriers commencent avec 11 de force.',
    })
    expect(Badges.description('MONSTERS_SLAIN_1')).toBe('dix ennemis tués')
    expect(ResultDescriptions.MOB).toBe('Tué par %s au niveau %d')
    expect(HeroClasses.perks('WARRIOR')[0]).toBe('Les guerriers commencent avec 11 de force.')
    Strings.reset()
    expect(Badges.description('MONSTERS_SLAIN_1')).toBe('10 enemies slain')
  })

  it('refuses a key it does not have', () => {
    expect(() => text('nowhere.TXT_X')).toThrow(/No text "nowhere.TXT_X"/)
  })
})
