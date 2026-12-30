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

// A mob from data alone, as a mod adds one: it spawns, looks the part,
// fights by its behaviours and comes back from a save.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import '@/pixeldungeon/registry'
import { forName } from '@/java/registry'
import { Bundle } from '@/watabou/utils/Bundle'
import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Statistics } from '@/pixeldungeon/Statistics'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Char } from '@/pixeldungeon/actors/Char'
import { Poison } from '@/pixeldungeon/actors/buffs/Poison'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { Bestiary } from '@/pixeldungeon/actors/mobs/Bestiary'
import type { Mob } from '@/pixeldungeon/actors/mobs/Mob'
import { MagicMissile } from '@/pixeldungeon/effects/MagicMissile'
import { Generator } from '@/pixeldungeon/items/Generator'
import { Level } from '@/pixeldungeon/levels/Level'
import { RatSprite } from '@/pixeldungeon/sprites/RatSprite'
import { Content } from './Content'
import { DataMob } from './DataMob'
import { DataMobSprite } from './DataMobSprite'
import type { MobDef } from './types'

function newGame(): Hero {
  Actor.clear()
  Dungeon.depth = 0
  Statistics.deepestFloor = 0
  Dungeon.challenges = 0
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

const SLIME: MobDef = {
  name: 'acid slime',
  description: 'It spits.',
  look: {
    texture: 'rat.png',
    frame: [16, 15],
    idle: { fps: 2, loop: true, frames: [0, 1] },
    run: { fps: 10, loop: true, frames: [6, 7] },
    attack: { fps: 15, frames: [2, 3] },
    die: { fps: 10, frames: [11, 12] },
    blood: 0x00ff00,
  },
  hp: 20,
  defense: 4,
  attack: 9,
  damage: [2, 4],
  armor: 1,
  exp: 5,
  maxLvl: 9,
  ai: 'ranged',
  bolt: { missile: 'poison', damage: [3, 3] },
  fleeBelow: 0.25,
  onHit: [{ buff: 'actors.buffs.Poison', duration: 4 }],
}

beforeEach(() => {
  Content.layerMobs({ 'test:Slime': SLIME })
})

afterEach(() => {
  Content.reset()
  Generator.reset()
  vi.restoreAllMocks()
})

describe('a mob from data', () => {
  it('gets a class of its own, registered under its id', () => {
    const cls = Content.mobClass<new () => Mob>('test:Slime')
    expect(forName('test:Slime')).toBe(cls)
    const slime = new cls()
    expect(slime).toBeInstanceOf(DataMob)
    expect(slime.name).toBe('acid slime')
    expect(slime.HT).toBe(20)
    expect(slime.description()).toBe('It spits.')
    // Made once, however often it is asked for.
    expect(Content.mobClass('test:Slime')).toBe(cls)
  })

  it('looks as its data says', () => {
    const slime = new (Content.mobClass<new () => Mob>('test:Slime'))()
    expect(slime.spriteClass.prototype).toBeInstanceOf(DataMobSprite)
    expect(slime.spriteClass.prototype).not.toBeInstanceOf(RatSprite)
  })

  it('spawns where the tables put it', () => {
    Content.layerSpawns({ depths: { 3: [[1, 'test:Slime']] } })
    expect(Bestiary.mob(3).name).toBe('acid slime')
  })

  it('bites with what its hits carry', () => {
    const hero = newGame()
    const slime = new (Content.mobClass<new () => Mob>('test:Slime'))()
    slime.attackProc(hero, 2)
    expect(hero.buff(Poison)).not.toBeNull()
  })

  it('fires bolts from afar, poisoning on a hit', () => {
    const hero = newGame()
    const slime = new (Content.mobClass<new () => Mob>('test:Slime'))()
    vi.spyOn(Level, 'adjacent').mockReturnValue(false)
    vi.spyOn(Random, 'Float').mockReturnValue(0)
    const hp = hero.HP
    ;(slime as unknown as { enemy: unknown }).enemy = hero
    vi.spyOn(Actor.prototype as unknown as { next(): void }, 'next').mockImplementation(() => {})
    // No sprite, so the bolt lands at once.
    vi.spyOn(Char, 'hit').mockReturnValue(true)
    expect(slime.doAttack(hero)).toBe(true)
    expect(hero.HP).toBe(hp - 3)
    expect(hero.buff(Poison)).not.toBeNull()
  })

  it("lands its bolt with a game sprite's, which only plays the casting", () => {
    const hero = newGame()
    const slime = new (Content.mobClass<new () => Mob>('test:Slime'))()
    vi.spyOn(Level, 'adjacent').mockReturnValue(false)
    vi.spyOn(Random, 'Float').mockReturnValue(1)
    vi.spyOn(Char, 'hit').mockReturnValue(true)
    const next = vi.spyOn(Actor.prototype as unknown as { next(): void }, 'next').mockImplementation(() => {})
    ;(slime as unknown as { enemy: unknown }).enemy = hero
    Level.fieldOfView[slime.pos] = true
    const zap = vi.fn()
    // Off the stage: the bolt lands at once.
    slime.sprite = { zap, parent: null } as unknown as Mob['sprite']
    const hp = hero.HP
    expect(slime.doAttack(hero)).toBe(true)
    expect(hero.HP).toBe(hp - 3)
    // On it: the casting plays and the bolt is drawn here, landing after.
    const missile = vi.spyOn(MagicMissile, 'poison').mockImplementation((_g, _f, _t, cb) => cb?.call())
    slime.sprite = { zap, parent: {} } as unknown as Mob['sprite']
    expect(slime.doAttack(hero)).toBe(false)
    expect(zap).toHaveBeenCalledWith(hero.pos)
    expect(missile).toHaveBeenCalled()
    expect(hero.HP).toBe(hp - 6)
    expect(next).toHaveBeenCalled()
    Level.fieldOfView[slime.pos] = false
  })

  it('runs once badly hurt', () => {
    const hero = newGame()
    const slime = new (Content.mobClass<new () => Mob>('test:Slime'))()
    slime.damage(10, hero)
    expect(slime.state).not.toBe(slime.FLEEING)
    slime.damage(6, hero)
    expect(slime.state).toBe(slime.FLEEING)
  })

  it('comes back from a save', () => {
    const slime = new (Content.mobClass<new () => Mob>('test:Slime'))()
    slime.HP = 7
    const bundle = new Bundle()
    bundle.put('mob', slime)
    const back = Bundle.read(Bundle.write(bundle))!.get('mob') as Mob
    expect(back).toBeInstanceOf(DataMob)
    expect(back.name).toBe('acid slime')
    expect(back.HP).toBe(7)
  })

  it('refuses a look the data does not give', () => {
    Content.layerMobs({ 'test:Faceless': { name: 'faceless' } })
    expect(() => new (Content.lookClass<new () => DataMobSprite>('test:Faceless'))()).toThrow(/no look/)
  })
})
