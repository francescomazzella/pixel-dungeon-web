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

// Player-installed mods: what gets in, what it changes, and what saves keep.

import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import '@/pixeldungeon/registry'
import { resetFilesForTests } from '@/java/files'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Statistics } from '@/pixeldungeon/Statistics'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { Bestiary } from '@/pixeldungeon/actors/mobs/Bestiary'
import { Gnoll } from '@/pixeldungeon/actors/mobs/Gnoll'
import { Generator } from '@/pixeldungeon/items/Generator'
import { Level } from '@/pixeldungeon/levels/Level'
import { Sword } from '@/pixeldungeon/items/weapon/melee/Sword'
import { Seed as FirebloomSeed } from '@/pixeldungeon/plants/Firebloom'
import { ItemSpriteSheet } from '@/pixeldungeon/sprites/ItemSpriteSheet'
import { Content } from './Content'
import { Strings, text } from './Strings'
import { FORMAT, MissingModsError, ModError, Mods, type ModDef } from './Mods'

function newGame(): Hero {
  Actor.clear()
  Dungeon.depth = 0
  Statistics.deepestFloor = 0
  Dungeon.challenges = 0
  Dungeon.modsLoaded = [] // as Dungeon.init does
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)
  const hero = new Hero()
  Dungeon.hero = hero
  HeroClasses.initHero('WARRIOR', hero)
  hero.live()

  const level = Dungeon.newLevel()
  Dungeon.switchLevel(level, level.entrance)
  Actor.occupyCell(hero)
  for (const mob of [...level.mobs]) {
    level.mobs.delete(mob)
    Actor.remove(mob)
  }
  return hero
}

const SLIMES: ModDef = {
  format: FORMAT,
  id: 'slimes',
  name: 'Slimes',
  mobs: {
    'slimes:Slime': {
      name: 'slime',
      sprite: 'sprites.RatSprite',
      hp: 9,
      damage: [1, 3],
      onHit: [{ buff: 'actors.buffs.Poison', duration: 3 }],
    },
    Gnoll: { hp: 30 },
  },
  spawns: { depths: { 1: [[1, 'slimes:Slime']] } },
}

const json = (mod: object): string => JSON.stringify(mod)

beforeEach(() => {
  resetFilesForTests()
})

afterEach(() => {
  Content.reset()
  Generator.reset()
  Mods.resetForTests()
})

describe('installing', () => {
  it('keeps a good mod, on', () => {
    expect(Mods.install(json(SLIMES)).id).toBe('slimes')
    expect(Mods.installed()).toEqual([{ mod: SLIMES, enabled: true }])
  })

  it('replaces a mod installed again, and turns one off and removes it', () => {
    Mods.install(json(SLIMES))
    Mods.install(json({ ...SLIMES, name: 'Slimes 2' }))
    expect(Mods.installed().map((m) => m.mod.name)).toEqual(['Slimes 2'])
    Mods.setEnabled('slimes', false)
    expect(Mods.installed()[0].enabled).toBe(false)
    Mods.remove('slimes')
    expect(Mods.installed()).toEqual([])
  })

  it.each([
    ['not JSON', 'nope', /not a Pixel Dungeon mod/],
    ['another file', json({ format: 'pixel-dungeon-web-saves' }), /not a Pixel Dungeon mod/],
    ['a bad id', json({ ...SLIMES, id: 'Has Spaces' }), /needs an id/],
    ['no name', json({ ...SLIMES, name: '' }), /needs a name/],
    [
      'a new mob outside its namespace',
      json({ ...SLIMES, mobs: { Slime: { name: 's', hp: 1, sprite: 'sprites.RatSprite' } } }),
      /named "slimes:Slime"/,
    ],
    [
      'a new mob with no look',
      json({ ...SLIMES, mobs: { 'slimes:Slime': { name: 's', hp: 1 } } }),
      /needs a look/,
    ],
    [
      'a missing sprite',
      json({ ...SLIMES, mobs: { 'slimes:Slime': { name: 's', hp: 1, sprite: 'sprites.NoSprite' } } }),
      /no sprite/,
    ],
    [
      'a missing buff',
      json({
        ...SLIMES,
        mobs: { 'slimes:Slime': { ...SLIMES.mobs!['slimes:Slime'], onHit: [{ buff: 'actors.buffs.Nope' }] } },
      }),
      /no buff/,
    ],
    ['a bad number', json({ ...SLIMES, mobs: { Gnoll: { hp: -1 } } }), /hp must be a number/],
    ['a bad range', json({ ...SLIMES, mobs: { Gnoll: { damage: [5, 1] } } }), /damage must be/],
    ['a ranged mob with no bolt', json({ ...SLIMES, mobs: { Gnoll: { ai: 'ranged' } } }), /needs a bolt/],
    [
      'a spawn of nothing',
      json({ ...SLIMES, spawns: { depths: { 2: [[1, 'Nobody']] } } }),
      /does not exist: "Nobody"/,
    ],
    ['a bad depth', json({ ...SLIMES, spawns: { depths: { zero: [[1, 'Rat']] } } }), /not a depth/],
    ['a missing loot category', json({ ...SLIMES, loot: { TOYS: { prob: 1 } } }), /no loot category/],
    ['a missing item', json({ ...SLIMES, loot: { MISC: { items: [[1, 'items.Nope']] } } }), /no item/],
    [
      'a look with no image',
      json({
        ...SLIMES,
        mobs: {
          'slimes:Slime': {
            name: 's',
            hp: 1,
            look: {
              texture: 'slimes:x.png',
              frame: [8, 8],
              idle: { fps: 1, frames: [0] },
              run: { fps: 1, frames: [0] },
              attack: { fps: 1, frames: [0] },
              die: { fps: 1, frames: [0] },
            },
          },
        },
      }),
      /no image/,
    ],
    ['made-up text', json({ ...SLIMES, strings: { 'nowhere.TXT_X': 'x' } }), /no text "nowhere.TXT_X"/],
    [
      "another mod's text, from a mod that is not a translation",
      json({ ...SLIMES, strings: { 'shades:Shade.blink': 'x' } }),
      /no text "shades:Shade.blink"/,
    ],
    [
      'text that drops a placeholder',
      json({ ...SLIMES, strings: { 'actors.Char.TXT_DEFEAT': '%s won' } }),
      /keep its placeholders, in order: %s%s/,
    ],
    [
      'a made-up sprite',
      json({ ...SLIMES, sprites: { 'sprites.NoSprite': {} } }),
      /no sprite "sprites.NoSprite"/,
    ],
    [
      'a sprite with a bad animation',
      json({ ...SLIMES, sprites: { 'sprites.RatSprite': { anims: { runAnim: { fps: 0, frames: [] } } } } }),
      /runAnim needs fps and frames/,
    ],
    ['a made-up item', json({ ...SLIMES, items: { 'items.Nope': { price: 1 } } }), /no item "items.Nope"/],
    [
      'a bad item tier',
      json({ ...SLIMES, items: { 'items.weapon.melee.Sword': { tier: 0 } } }),
      /tier must be/,
    ],
    [
      'a missing item picture',
      json({ ...SLIMES, items: { 'items.weapon.melee.Sword': { image: 'NOPE' } } }),
      /no item picture/,
    ],
    [
      'an image outside its namespace',
      json({ ...SLIMES, images: { 'x.png': 'data:image/png;base64,AA==' } }),
      /must be named "slimes:/,
    ],
  ])('refuses %s, saying why, and keeps nothing', (_what, text, why) => {
    expect(() => Mods.install(text)).toThrow(ModError)
    expect(() => Mods.install(text)).toThrow(why)
    expect(Mods.installed()).toEqual([])
  })
})

describe('applying', () => {
  it('lays a mod over the game, and records it', async () => {
    Mods.install(json(SLIMES))
    expect(await Mods.applyInstalled()).toEqual({ applied: ['slimes'], failed: [] })
    expect(Mods.active()).toEqual(['slimes'])
    expect(new Gnoll().HT).toBe(30)
    const slime = Bestiary.mob(1)
    expect(slime.name).toBe('slime')
    expect(slime.HT).toBe(9)
  })

  it('changes items, inner classes too', async () => {
    Mods.install(
      json({
        format: FORMAT,
        id: 'shop',
        name: 'Shop',
        items: {
          'items.weapon.melee.Sword': { price: 999 },
          'plants.Firebloom.Seed': { image: 'SEED_ICECAP' },
        },
      }),
    )
    await Mods.applyInstalled()
    expect(new Sword().price()).toBe(999)
    expect(new FirebloomSeed().getImage()).toBe(ItemSpriteSheet.SEED_ICECAP)
  })

  it('changes the game’s text, placeholders and all', async () => {
    Mods.install(
      json({
        format: FORMAT,
        id: 'fr',
        name: 'Français',
        strings: { 'windows.WndSettings.TXT_MUSIC': 'Musique', 'actors.Char.TXT_DEFEAT': '%s a vaincu %s' },
      }),
    )
    await Mods.applyInstalled()
    expect(text('windows.WndSettings.TXT_MUSIC')).toBe('Musique')
    expect(text('actors.Char.TXT_DEFEAT')).toBe('%s a vaincu %s')
    Content.reset()
    expect(text('windows.WndSettings.TXT_MUSIC')).toBe('Music')
  })

  it("keeps a mod's own text under its id, for its code and for translations", async () => {
    Mods.install(json({ ...SLIMES, strings: { 'slimes:Slime.squelch': 'The slime squelches.' } }))
    Mods.install(
      json({
        format: FORMAT,
        id: 'fr',
        name: 'Français',
        language: 'Francais',
        strings: { 'slimes:Slime.squelch': 'Le slime gargouille.' },
      }),
    )
    await Mods.applyInstalled()
    expect(text('slimes:Slime.squelch')).toBe('The slime squelches.')
    Strings.setLanguage('fr')
    expect(text('slimes:Slime.squelch')).toBe('Le slime gargouille.')
    Strings.setLanguage('')
  })

  it('re-cuts an upstream sprite', async () => {
    Mods.install(
      json({
        format: FORMAT,
        id: 'fast-rats',
        name: 'Fast rats',
        sprites: { 'sprites.RatSprite': { anims: { runAnim: { fps: 30, loop: true, frames: [6, 7] } } } },
      }),
    )
    await Mods.applyInstalled()
    const rat = Content.sprite('sprites.RatSprite')
    expect(rat.anims.runAnim).toEqual({ fps: 30, loop: true, frames: [6, 7] })
    expect(rat.anims.idleAnim.frames).toEqual([0, 0, 0, 1])
    expect(rat.texture).toBe('rat.png')
  })

  it('skips a mod that is off, and one that no longer fits', async () => {
    Mods.install(json(SLIMES))
    Mods.setEnabled('slimes', false)
    Mods.install(json({ format: FORMAT, id: 'other', name: 'Other', mobs: { Gnoll: { hp: 5 } } }))
    // Tamper with the stored copy, as an older install might be.
    const stored = Mods.installed().map((m) =>
      m.mod.id === 'other' ? { ...m, mod: { ...m.mod, mobs: { Gnoll: { hp: -5 } } } } : m,
    )
    const { writeFile } = await import('@/java/files')
    writeFile('mods.json', JSON.stringify(stored))
    expect(await Mods.applyInstalled()).toEqual({ applied: [], failed: ['other'] })
    expect(new Gnoll().HT).toBe(12)
  })
})

describe('saves', () => {
  it('record the mods a game is played with, and need them to load', async () => {
    Mods.install(json(SLIMES))
    await Mods.applyInstalled()
    newGame()
    Dungeon.saveGame('modded.dat')
    expect(Dungeon.modsOf(Dungeon.gameBundle('modded.dat'))).toEqual(['slimes'])

    Mods.resetForTests()
    Content.reset()
    expect(() => Dungeon.loadGameFile('modded.dat')).toThrow(MissingModsError)
    expect(() => Dungeon.loadGameFile('modded.dat')).toThrow(/not turned on: slimes/)
  })

  it('do not record dev mods, but load with one standing in, and keep needing it', async () => {
    await Mods.apply(Mods.parse(json(SLIMES)), true)
    newGame()
    Dungeon.saveGame('dev.dat')
    expect(Dungeon.modsOf(Dungeon.gameBundle('dev.dat'))).toEqual([])

    // A game that needs slimes, loaded while slimes is a dev mod...
    Mods.resetForTests()
    Mods.install(json(SLIMES))
    await Mods.applyInstalled()
    newGame()
    Dungeon.saveGame('needs.dat')
    Mods.resetForTests()
    Content.reset()
    await Mods.apply(Mods.parse(json(SLIMES)), true)
    expect(() => Dungeon.loadGameFile('needs.dat')).not.toThrow()
    // ...and saved again, still needs it.
    Dungeon.saveGame('needs.dat')
    expect(Dungeon.modsOf(Dungeon.gameBundle('needs.dat'))).toEqual(['slimes'])
  })

  it('from before mods name none, and load as ever', () => {
    newGame()
    Dungeon.saveGame('plain.dat')
    expect(Dungeon.modsOf(Dungeon.gameBundle('plain.dat'))).toEqual([])
    expect(() => Dungeon.loadGameFile('plain.dat')).not.toThrow()
  })
})
