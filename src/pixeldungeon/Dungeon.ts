/*
 * Pixel Dungeon
 * Copyright (C) 2012-2015 Oleg Dolya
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

import { notPorted, skipped } from '@/java/notPorted'
import type { Item } from '@/pixeldungeon/items/Item'
import { bindLate, late, optionalLate } from '@/pixeldungeon/late'
import { Random } from '@/watabou/utils/Random'
import { Level } from './levels/Level'
import { GameScene } from './scenes/GameScene'
import { BArray } from './utils/BArray'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Actor } from './actors/Actor'
import type { Char } from './actors/Char'
import type { Hero } from './actors/hero/Hero'
import type { HeroClass } from './actors/hero/HeroClass'
import { deleteFile, readFile, writeFile } from '@/java/files'
import { Bundle } from '@/watabou/utils/Bundle'
import { Statistics } from './Statistics'
import { Utils } from './utils/Utils'

/**
 * PARTIAL PORT — vertical slice.
 *
 * The global game state: which floor we are on, its level, and the hero.
 * Saving/loading, depth transitions and the win/lose paths are not ported.
 */
export class Dungeon {
  private constructor() {}

  public static hero: Hero | null = null
  public static level: Level = null as unknown as Level

  public static depth = 0
  public static gold = 0

  // Quest-item bookkeeping: how many of each guaranteed item have spawned.
  public static potionOfStrength = 0
  public static scrollsOfUpgrade = 0
  public static scrollsOfEnchantment = 0
  public static dewVial = false

  public static nightMode = false

  public static challenges = 0

  /** Cells the hero can currently see; sized with the level. */
  public static visible: boolean[] = []

  public static isChallenged(mask: number): boolean {
    return (Dungeon.challenges & mask) !== 0
  }

  public static bossLevel(): boolean {
    return Dungeon.bossLevelAt(Dungeon.depth)
  }

  /** Upstream `bossLevel( int depth )`. */
  public static bossLevelAt(depth: number): boolean {
    return depth === 5 || depth === 10 || depth === 15 || depth === 20 || depth === 25
  }

  public static shopOnLevel(): boolean {
    return Dungeon.depth === 6 || Dungeon.depth === 11 || Dungeon.depth === 16
  }

  public static posNeeded(): boolean {
    const quota = [4, 2, 9, 4, 14, 6, 19, 8, 24, 9]
    return Dungeon.chance(quota, Dungeon.potionOfStrength)
  }

  public static souNeeded(): boolean {
    const quota = [5, 3, 10, 6, 15, 9, 20, 12, 25, 13]
    return Dungeon.chance(quota, Dungeon.scrollsOfUpgrade)
  }

  public static soeNeeded(): boolean {
    return Random.Int(12 * (1 + Dungeon.scrollsOfEnchantment)) < Dungeon.depth
  }

  /** Probability of spawning one more of a quota item so the target is met by `qDepth`. */
  private static chance(quota: number[], number: number): boolean {
    for (let i = 0; i < quota.length; i += 2) {
      const qDepth = quota[i]
      if (Dungeon.depth <= qDepth) {
        const qNumber = quota[i + 1]
        return Random.Float() < (qNumber - number) / (qDepth - Dungeon.depth + 1)
      }
    }

    return false
  }

  /** Recomputes the hero's field of view, marks it visited, and refreshes the fog. */
  public static observe(): void {
    if (Dungeon.level === null || Dungeon.hero === null) {
      return
    }

    Dungeon.level.updateFieldOfView(Dungeon.hero)
    for (let i = 0; i < Dungeon.visible.length; i++) {
      Dungeon.visible[i] = Level.fieldOfView[i]
    }

    BArray.or(Dungeon.level.visited, Dungeon.visible, Dungeon.level.visited)

    GameScene.afterObserve()
  }

  public static fail(desc: string): void {
    skipped(`Dungeon.fail: ${desc}`)
  }

  public static win(desc: string): void {
    skipped(`Dungeon.win: ${desc}`)
  }

  /** Makes `level` current, schedules its actors, and places the hero at `pos` (-1: the exit). */
  public static switchLevel(level: Level, pos: number): void {
    Dungeon.nightMode = new Date().getHours() < 7

    Dungeon.level = level
    Actor.init()

    const respawner = level.respawner()
    if (respawner !== null) {
      Actor.add(respawner)
    }

    const hero = Dungeon.hero as Hero
    hero.pos = pos !== -1 ? pos : level.exit

    // Upstream extends the view distance while a Light buff is active.
    skipped('Dungeon.switchLevel Light buff')
    hero.viewDistance = level.viewDistance

    Dungeon.observe()
  }

  /** Scratch grid for findPath; allocated lazily to stay out of module evaluation. */
  private static passable: boolean[] = []

  /**
   * The next step from `from` toward `to` over `pass`, treating visible
   * creatures as obstacles. Returns -1 when there is no way through.
   */
  public static findPath(ch: Char, from: number, to: number, pass: boolean[], visible: boolean[]): number {
    if (Level.adjacent(from, to)) {
      return Actor.findChar(to) === null && (pass[to] || Level.avoid[to]) ? to : -1
    }

    if (Dungeon.passable.length !== Level.LENGTH) {
      Dungeon.passable = new Array<boolean>(Level.LENGTH).fill(false)
    }
    const passable = Dungeon.passable

    // Amok and Rage come through `late`: they are Actors, and Actor imports Dungeon.
    const amok = optionalLate('Amok')
    const rage = optionalLate('Rage')
    if (ch.flying || (amok !== null && ch.buff(amok) !== null) || (rage !== null && ch.buff(rage) !== null)) {
      BArray.or(pass, Level.avoid, passable)
    } else {
      for (let i = 0; i < Level.LENGTH; i++) {
        passable[i] = pass[i]
      }
    }

    // Upstream: `actor instanceof Char`. Dungeon is imported by Actor, so a
    // runtime import of Char here would close the Actor -> Char cycle.
    for (const actor of Actor.allActors()) {
      const other = actor.asChar()
      if (other !== null) {
        const pos = other.pos
        if (visible[pos]) {
          passable[pos] = false
        }
      }
    }

    return PathFinder.getStep(from, to, passable)
  }

  /** The next step *away* from `from`, for a fleeing creature. */
  /** Upstream sends the item down to the next level's `droppedItems`. */
  public static dropToChasm(_item: Item): void {
    skipped('Dungeon.dropToChasm (needs droppedItems)')
  }

  public static flee(ch: Char, cur: number, from: number, pass: boolean[], visible: boolean[]): number {
    if (Dungeon.passable.length !== Level.LENGTH) {
      Dungeon.passable = new Array<boolean>(Level.LENGTH).fill(false)
    }
    const passable = Dungeon.passable

    if (ch.flying) {
      BArray.or(pass, Level.avoid, passable)
    } else {
      for (let i = 0; i < Level.LENGTH; i++) {
        passable[i] = pass[i]
      }
    }

    for (const actor of Actor.allActors()) {
      const other = actor.asChar()
      if (other !== null) {
        const pos = other.pos
        if (visible[pos]) {
          passable[pos] = false
        }
      }
    }
    passable[cur] = true

    return PathFinder.getStepBack(cur, from, passable)
  }

  private static readonly RG_GAME_FILE = 'game.dat'
  private static readonly RG_DEPTH_FILE = 'depth%d.dat'

  private static readonly WR_GAME_FILE = 'warrior.dat'
  private static readonly WR_DEPTH_FILE = 'warrior%d.dat'

  private static readonly MG_GAME_FILE = 'mage.dat'
  private static readonly MG_DEPTH_FILE = 'mage%d.dat'

  private static readonly RN_GAME_FILE = 'ranger.dat'
  private static readonly RN_DEPTH_FILE = 'ranger%d.dat'

  private static readonly LEVEL = 'level'

  /**
   * PARTIAL: only the Sewers are ported, boss floor included; everything below
   * needs its own level classes.
   */
  public static newLevel(): Level {
    Dungeon.level = null as unknown as Level
    Actor.clear()

    Dungeon.depth++
    if (Dungeon.depth > Statistics.deepestFloor) {
      Statistics.deepestFloor = Dungeon.depth

      if (Statistics.qualifiedForNoKilling) {
        Statistics.completedWithNoKilling = true
      } else {
        Statistics.completedWithNoKilling = false
      }
    }

    Dungeon.visible.fill(false)

    let level: Level
    switch (Dungeon.depth) {
      case 1:
      case 2:
      case 3:
      case 4:
        level = new late.SewerLevel()
        break
      case 5:
        level = new late.SewerBossLevel()
        break
      default:
        // Undo the step down, so a failed descent leaves the hero where he was.
        Dungeon.depth--
        notPorted(`Dungeon.newLevel for depth ${Dungeon.depth + 1} (only the Sewers are ported)`)
    }

    level.create()

    Statistics.qualifiedForNoKilling = !Dungeon.bossLevel()

    return level
  }

  public static resetLevel(): void {
    Actor.clear()

    Dungeon.visible.fill(false)

    Dungeon.level.reset()
    Dungeon.switchLevel(Dungeon.level, Dungeon.level.entrance)
  }

  public static gameFile(cl: HeroClass): string {
    switch (cl) {
      case 'WARRIOR':
        return Dungeon.WR_GAME_FILE
      case 'MAGE':
        return Dungeon.MG_GAME_FILE
      case 'HUNTRESS':
        return Dungeon.RN_GAME_FILE
      default:
        return Dungeon.RG_GAME_FILE
    }
  }

  private static depthFile(cl: HeroClass): string {
    switch (cl) {
      case 'WARRIOR':
        return Dungeon.WR_DEPTH_FILE
      case 'MAGE':
        return Dungeon.MG_DEPTH_FILE
      case 'HUNTRESS':
        return Dungeon.RN_DEPTH_FILE
      default:
        return Dungeon.RG_DEPTH_FILE
    }
  }

  public static saveAll(): void {
    notPorted('Dungeon.saveAll (needs saveGame: the hero, badges, quests)')
  }

  public static deleteGame(cl: HeroClass, deleteLevels: boolean): void {
    deleteFile(Dungeon.gameFile(cl))

    if (deleteLevels) {
      let depth = 1
      while (deleteFile(Utils.format(Dungeon.depthFile(cl), depth))) {
        depth++
      }
    }

    skipped('Dungeon.deleteGame GamesInProgress')
  }

  /** Upstream writes through `Game.instance.openFileOutput`; see java/files.ts. */
  public static saveLevel(): void {
    const bundle = new Bundle()
    bundle.put(Dungeon.LEVEL, Dungeon.level)

    writeFile(
      Utils.format(Dungeon.depthFile((Dungeon.hero as Hero).heroClass), Dungeon.depth),
      Bundle.write(bundle),
    )
  }

  public static loadLevel(cl: HeroClass): Level {
    Dungeon.level = null as unknown as Level
    Actor.clear()

    const name = Utils.format(Dungeon.depthFile(cl), Dungeon.depth)
    const bundle = Bundle.read(readFile(name))
    if (bundle === null) {
      throw new Error(`Dungeon.loadLevel: ${name} is not a bundle`)
    }

    return bundle.get(Dungeon.LEVEL) as Level
  }
}

// ItemSprite reaches Dungeon through `late`; see late.ts.
bindLate('Dungeon', Dungeon)
