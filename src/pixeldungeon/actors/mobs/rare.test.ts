/*
 * Pixel Dungeon
 * Copyright (C) 2012-2015 Oleg Dolya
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

// The rare variants, Lloyd's beacon and the return it opens, and haste.

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import '@/pixeldungeon/registry'
import { Bundle } from '@/watabou/utils/Bundle'
import { Game } from '@/watabou/noosa/Game'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Random } from '@/watabou/utils/Random'
import { Badges } from '@/pixeldungeon/Badges'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Statistics } from '@/pixeldungeon/Statistics'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Bleeding } from '@/pixeldungeon/actors/buffs/Bleeding'
import { Blindness } from '@/pixeldungeon/actors/buffs/Blindness'
import { Buff } from '@/pixeldungeon/actors/buffs/Buff'
import { Paralysis } from '@/pixeldungeon/actors/buffs/Paralysis'
import { Slow } from '@/pixeldungeon/actors/buffs/Slow'
import { Speed } from '@/pixeldungeon/actors/buffs/Speed'
import { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { HeroClasses } from '@/pixeldungeon/actors/hero/HeroClass'
import { LloydsBeacon } from '@/pixeldungeon/items/LloydsBeacon'
import { Level } from '@/pixeldungeon/levels/Level'
import { InterlevelScene } from '@/pixeldungeon/scenes/InterlevelScene'
import { Acidic } from './Acidic'
import { Albino } from './Albino'
import { Bandit } from './Bandit'
import { Bestiary } from './Bestiary'
import { Brute } from './Brute'
import { Goo } from './Goo'
import { Monk } from './Monk'
import { Rat } from './Rat'
import { Scorpio } from './Scorpio'
import { Senior } from './Senior'
import { Shielded } from './Shielded'
import { Thief } from './Thief'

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

/** A cell with nothing standing in it or beside it. */
function quietCell(): number {
  for (let c = Level.WIDTH + 1; c < Level.LENGTH - Level.WIDTH - 1; c++) {
    if (
      Level.passable[c] &&
      !Level.avoid[c] &&
      Actor.findChar(c) === null &&
      Dungeon.level.heaps.get(c) === null
    ) {
      if (Level.NEIGHBOURS8.every((d) => Actor.findChar(c + d) === null)) {
        return c
      }
    }
  }
  throw new Error('no quiet cell')
}

function place(hero: Hero, cell: number): void {
  Actor.freeCell(hero.pos)
  hero.pos = cell
  Actor.occupyCell(hero)
}

const RARES = ['RARE_ALBINO', 'RARE_BANDIT', 'RARE_SHIELDED', 'RARE_SENIOR', 'RARE_ACIDIC', 'RARE'] as const

beforeAll(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
})

beforeEach(() => {
  Dungeon.hero = null
  for (const badge of RARES) {
    Badges.disown(badge)
  }
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  for (const badge of RARES) {
    Badges.disown(badge)
  }
})

describe('Bestiary.mutable', () => {
  it('turns one in thirty of each base mob into its rare variant', () => {
    const pairs = [
      [Rat, Albino],
      [Thief, Bandit],
      [Brute, Shielded],
      [Monk, Senior],
      [Scorpio, Acidic],
    ] as const
    // The depth's pick, forced: each base mob's content id is its class name.
    const mobId = vi.spyOn(Bestiary as unknown as { mobId(d: number): string }, 'mobId')
    for (const [base, rare] of pairs) {
      mobId.mockReturnValue(base.name)
      const int = vi.spyOn(Random, 'Int').mockReturnValue(0)
      expect(Bestiary.mutable(1)).toBeInstanceOf(rare)
      expect(int).toHaveBeenCalledWith(30)
      int.mockReturnValue(1)
      const plain = Bestiary.mutable(1)
      expect(plain.constructor).toBe(base)
      int.mockRestore()
    }
    // Anything else stays itself.
    mobId.mockReturnValue('Goo')
    vi.spyOn(Random, 'Int').mockReturnValue(0)
    expect(Bestiary.mutable(1).constructor).toBe(Goo)
  })
})

describe('the rare variants', () => {
  it('the albino rat is tougher, and half its bites draw blood', () => {
    newGame()
    const albino = new Albino()
    expect(albino.HT).toBe(15)
    expect(albino.HP).toBe(15)
    const victim = new Rat()

    vi.spyOn(Random, 'Int').mockReturnValue(0)
    expect(albino.attackProc(victim, 4)).toBe(4)
    expect(victim.buff(Bleeding)).not.toBeNull()

    const spared = new Rat()
    vi.spyOn(Random, 'Int').mockReturnValue(1)
    albino.attackProc(spared, 4)
    expect(spared.buff(Bleeding)).toBeNull()
  })

  it('the bandit blinds whoever he robs', () => {
    const hero = newGame()
    const bandit = new Bandit()
    const steal = (bandit as unknown as { steal(h: Hero): boolean }).steal.bind(bandit)
    vi.spyOn(Thief.prototype as unknown as { steal(h: Hero): boolean }, 'steal').mockReturnValueOnce(true)
    const between = vi.spyOn(Random, 'IntBetween').mockReturnValue(7)
    expect(steal(hero)).toBe(true)
    expect(between).toHaveBeenCalledWith(5, 12)
    expect(hero.buff(Blindness)).not.toBeNull()
    between.mockRestore()

    const other = newGame()
    vi.spyOn(Thief.prototype as unknown as { steal(h: Hero): boolean }, 'steal').mockReturnValueOnce(false)
    expect(steal(other)).toBe(false)
    expect(other.buff(Blindness)).toBeNull()
  })

  it('the shielded brute is hard to hit and blocks most of a blow', () => {
    const shielded = new Shielded()
    expect(shielded.dr()).toBe(10)
    expect(shielded.defenseVerb()).toBe('blocked')
    ;(shielded as unknown as { enemySeen: boolean }).enemySeen = true
    expect(shielded.defenseSkill(new Rat())).toBe(20)
  })

  it('the senior monk hits harder, and one blow in ten stuns', () => {
    newGame()
    const senior = new Senior()
    const range = vi.spyOn(Random, 'NormalIntRange').mockReturnValue(15)
    expect(senior.damageRoll()).toBe(15)
    expect(range).toHaveBeenCalledWith(12, 20)

    const victim = new Rat()
    vi.spyOn(Random, 'Int').mockReturnValue(0)
    senior.attackProc(victim, 1)
    expect(victim.buff(Paralysis)).not.toBeNull()
  })

  it('the acidic scorpio splashes whoever strikes it', () => {
    newGame()
    const acidic = new Acidic()
    const striker = new Rat()
    striker.HP = striker.HT = 20
    const range = vi.spyOn(Random, 'IntRange').mockReturnValue(3)
    expect(acidic.defenseProc(striker, 5)).toBe(5)
    expect(range).toHaveBeenCalledWith(0, 5)
    expect(striker.HP).toBe(17)

    range.mockReturnValue(0)
    acidic.defenseProc(striker, 5)
    expect(striker.HP).toBe(17)
  })

  it('each earns its badge when slain, and all five earn the trophy', () => {
    newGame()
    const kinds = [Albino, Bandit, Shielded, Senior, Acidic]
    const badges = RARES.slice(0, 5)
    for (let i = 0; i < kinds.length; i++) {
      const mob = new kinds[i]()
      mob.pos = quietCell()
      Dungeon.level.mobs.add(mob)
      Actor.add(mob)
      expect(Badges.isUnlocked(badges[i])).toBe(false)
      mob.die(null)
      expect(Badges.isUnlocked(badges[i])).toBe(true)
      expect(Badges.isUnlocked('RARE')).toBe(i === kinds.length - 1)
    }
  })
})

describe("Lloyd's beacon", () => {
  it('is set where the hero stands, glows, and says on which floor', () => {
    const hero = newGame()
    place(hero, quietCell())
    const beacon = new LloydsBeacon()
    expect(beacon.actions(hero)).toContain(LloydsBeacon.AC_SET)
    expect(beacon.actions(hero)).not.toContain(LloydsBeacon.AC_RETURN)
    expect(beacon.glowing()).toBeNull()

    beacon.execute(hero, LloydsBeacon.AC_SET)
    expect(beacon.actions(hero)).toContain(LloydsBeacon.AC_RETURN)
    expect(beacon.glowing()).not.toBeNull()
    expect(beacon.info()).toContain('level 1 of Pixel Dungeon')
    expect(beacon.isIdentified()).toBe(true)
    expect(beacon.isUpgradable()).toBe(false)
    expect(beacon.unique).toBe(true)
  })

  it('takes the hero back on the same floor, and is spent', () => {
    const hero = newGame()
    const mark = quietCell()
    place(hero, mark)
    const beacon = new LloydsBeacon()
    beacon.execute(hero, LloydsBeacon.AC_SET)

    place(hero, Dungeon.level.entrance)
    beacon.execute(hero, LloydsBeacon.AC_RETURN)
    expect(hero.pos).toBe(mark)
    expect(beacon.actions(hero)).not.toContain(LloydsBeacon.AC_RETURN)
  })

  it('from another floor, sends the hero through the RETURN scene', () => {
    const hero = newGame()
    const mark = quietCell()
    place(hero, mark)
    const beacon = new LloydsBeacon()
    beacon.execute(hero, LloydsBeacon.AC_SET)

    const scene = InterlevelScene.prototype as unknown as { descend(): void; returnTo(): void }
    scene.descend.call(null)
    expect(Dungeon.depth).toBe(2)
    Actor.occupyCell(hero)
    place(hero, quietCell())

    const switchScene = vi.spyOn(Game, 'switchScene').mockImplementation(() => {})
    beacon.execute(hero, LloydsBeacon.AC_RETURN)
    expect(switchScene).toHaveBeenCalledWith(InterlevelScene)
    expect(InterlevelScene.mode).toBe('RETURN')
    expect(InterlevelScene.returnDepth).toBe(1)
    expect(InterlevelScene.returnPos).toBe(mark)

    // What the scene's first update then does.
    scene.returnTo.call(null)
    expect(Dungeon.depth).toBe(1)
    expect(hero.pos).toBe(mark)
    InterlevelScene.mode = 'NONE'
  })

  it('will not work on a boss floor, or with a creature beside the hero', () => {
    const hero = newGame()
    const cell = quietCell()
    place(hero, cell)
    const beacon = new LloydsBeacon()

    const rat = new Rat()
    rat.pos = cell + 1
    Actor.add(rat)
    Actor.occupyCell(rat)
    beacon.execute(hero, LloydsBeacon.AC_SET)
    expect(beacon.actions(hero)).not.toContain(LloydsBeacon.AC_RETURN)
    Actor.remove(rat)
    Actor.freeCell(rat.pos)

    Dungeon.depth = 5
    beacon.execute(hero, LloydsBeacon.AC_SET)
    expect(beacon.actions(hero)).not.toContain(LloydsBeacon.AC_RETURN)
    Dungeon.depth = 1
    beacon.execute(hero, LloydsBeacon.AC_SET)
    expect(beacon.actions(hero)).toContain(LloydsBeacon.AC_RETURN)
  })

  it('keeps where it was set across a save', () => {
    const hero = newGame()
    const mark = quietCell()
    place(hero, mark)
    const beacon = new LloydsBeacon()
    beacon.execute(hero, LloydsBeacon.AC_SET)

    const bundle = new Bundle()
    beacon.storeInBundle(bundle)
    const back = new LloydsBeacon()
    back.restoreFromBundle(bundle)
    expect(back.actions(hero)).toContain(LloydsBeacon.AC_RETURN)
    expect(back.info()).toContain('level 1')

    const unset = new Bundle()
    new LloydsBeacon().storeInBundle(unset)
    const plain = new LloydsBeacon()
    plain.restoreFromBundle(unset)
    expect(plain.actions(hero)).not.toContain(LloydsBeacon.AC_RETURN)
  })

  it('is what Goo leaves, a third of the time', () => {
    newGame()
    const goo = new Goo()
    goo.pos = quietCell()
    const float = vi.spyOn(Random, 'Float').mockReturnValue(0.3)
    ;(goo as unknown as { dropLoot(): void }).dropLoot()
    expect(Dungeon.level.heaps.get(goo.pos)?.items.some((item) => item instanceof LloydsBeacon)).toBe(true)

    const other = new Goo()
    other.pos = quietCell()
    float.mockReturnValue(0.34)
    ;(other as unknown as { dropLoot(): void }).dropLoot()
    expect(other.pos).not.toBe(goo.pos)
    expect(Dungeon.level.heaps.get(other.pos)).toBeNull()
  })
})

describe('Speed', () => {
  it('halves the time everything takes, and undoes a slow', () => {
    newGame()
    const rat = new Rat()
    Actor.add(rat)
    const spend = (r: Rat, t: number) => (r as unknown as { spend(t: number): void }).spend(t)
    const cool = (r: Rat) => (r as unknown as { cooldown(): number }).cooldown()

    const base = cool(rat)
    Buff.affectFor(rat, Speed, Speed.DURATION)
    spend(rat, 2)
    expect(cool(rat) - base).toBe(1)

    Buff.affectFor(rat, Slow, 10)
    const before = cool(rat)
    spend(rat, 2)
    expect(cool(rat) - before).toBe(2)
  })
})
