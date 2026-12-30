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

// Translations: text mods a player picks a language from.

import { afterEach, describe, expect, it } from 'vitest'
import '@/pixeldungeon/registry'
import { readFileSync } from 'node:fs'
import { BitmapText, Font } from '@/watabou/noosa/BitmapText'
import { Content } from './Content'
import { FORMAT, ModError, Mods, type ModDef } from './Mods'
import { Strings, text } from './Strings'

const ITALIANO = Mods.parse(readFileSync('examples/mods/italiano.json', 'utf8'))
const JOKES: ModDef = {
  format: FORMAT,
  id: 'jokes',
  name: 'Jokes',
  strings: { 'scenes.TitleScene.TXT_PLAY': 'Go on then', 'scenes.TitleScene.TXT_ABOUT': 'Who made this?' },
}

afterEach(() => {
  Strings.setLanguage('')
  Content.reset()
  Mods.resetForTests()
})

describe('letters the fonts lack', () => {
  it('fold to ones they have, and ASCII is left be', () => {
    expect(Font.fold('Sì, più città')).toBe('Si, piu citta')
    expect(Font.fold('Straße, Æsir, œuvre')).toBe('Strasse, AEsir, oeuvre')
    expect(Font.fold('\u201cok\u201d \u2014 well\u2026')).toBe('"ok" - well...')
    expect(Font.fold('3º, ﬁne, ¿qué?')).toBe('3o, fine, ?que?')
    const ascii = 'Plain text: 100% (fine) ~ #1'
    expect(Font.fold(ascii)).toBe(ascii)
  })

  it('tell which character cannot be drawn at all', () => {
    expect(Font.undrawable('Città, perché')).toBeNull()
    expect(Font.undrawable('Привет')).toBe('П')
    expect(Font.undrawable('ok 日本')).toBe('日')
    expect(Font.undrawable('line\nbreak')).toBeNull()
  })

  it('are folded as text is set', () => {
    const t = new BitmapText('Città', null)
    expect((t as unknown as { text: string }).text).toBe('Citta')
    t.setText('Perché sì')
    expect((t as unknown as { text: string }).text).toBe('Perche si')
  })
})

describe('translations', () => {
  it("show only while chosen; other mods' text always does", async () => {
    await Mods.apply(JOKES)
    await Mods.apply(ITALIANO)
    expect(Strings.languages()).toEqual([{ id: 'italiano', name: 'Italiano' }])
    expect(text('scenes.TitleScene.TXT_PLAY')).toBe('Go on then')
    expect(text('windows.WndSettings.TXT_MUSIC')).toBe('Music')

    Strings.setLanguage('italiano')
    // The translation lies over the other mod's text, which shows where it is silent.
    expect(text('scenes.TitleScene.TXT_PLAY')).toBe('Gioca')
    expect(text('windows.WndSettings.TXT_MUSIC')).toBe('Musica')
    expect(text('scenes.TitleScene.TXT_ABOUT')).toBe('Info')
    expect(text('scenes.TitleScene.TXT_BADGES')).toBe('Medaglie')
    expect(text('items.food.Food.info')).toBe(Strings.original('items.food.Food.info'))

    Strings.setLanguage('')
    expect(text('scenes.TitleScene.TXT_PLAY')).toBe('Go on then')
    expect(text('windows.WndSettings.TXT_MUSIC')).toBe('Music')
  })

  it('wait for their mod: chosen first, shown once it applies, and again after a reload', async () => {
    Strings.setLanguage('italiano')
    expect(text('scenes.TitleScene.TXT_PLAY')).toBe('Play')
    await Mods.apply(ITALIANO)
    expect(text('scenes.TitleScene.TXT_PLAY')).toBe('Gioca')
    // A dev reload: the content starts over, and the mods apply again.
    Content.reset()
    expect(text('scenes.TitleScene.TXT_PLAY')).toBe('Play')
    await Mods.apply(ITALIANO)
    expect(text('scenes.TitleScene.TXT_PLAY')).toBe('Gioca')
  })

  it('are refused when they hold more than text, or text the fonts cannot draw', () => {
    const bad = (more: Partial<ModDef>): string => {
      try {
        Mods.check({ format: FORMAT, id: 'xx', name: 'Xx', language: 'Xx', strings: {}, ...more })
        return 'accepted'
      } catch (e) {
        expect(e).toBeInstanceOf(ModError)
        return (e as Error).message
      }
    }
    expect(bad({ mobs: { Gnoll: { hp: 1 } } })).toMatch(/holds only strings, not mobs/)
    expect(bad({ language: '  ' })).toMatch(/language must name the language/)
    expect(bad({ language: 'Русский' })).toMatch(/language must name the language/)
    expect(bad({ strings: { 'scenes.TitleScene.TXT_PLAY': 'Играть' } })).toMatch(/cannot draw: "И"/)
    expect(bad({ strings: { 'scenes.TitleScene.TXT_PLAY': 'Jouer à fond' } })).toBe('accepted')
    // Any mod's text, not just a translation's.
    expect(() => Mods.check({ ...JOKES, strings: { 'scenes.TitleScene.TXT_PLAY': '遊ぶ' } })).toThrow(
      /cannot draw/,
    )
  })
})
