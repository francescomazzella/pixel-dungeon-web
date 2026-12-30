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

import type { Item } from '@/pixeldungeon/items/Item'
import { bindLate, late, optionalLate } from '@/pixeldungeon/late'
import { Random } from '@/watabou/utils/Random'
import { Seed } from '@/pixeldungeon/Seed'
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
import { Game } from '@/watabou/noosa/Game'
import type { Bundlable } from '@/watabou/utils/Bundle'
import { Badges } from './Badges'
import { MissingModsError, Mods } from './content/Mods'
import { GamesInProgress, type Info } from './GamesInProgress'
import { Journal } from './Journal'
import { PixelDungeon } from './PixelDungeon'

/**
 * The global game state: which floor we are on, its level, the hero, the
 * quests, the saves, and winning and losing.
 */
export class Dungeon {
  private constructor() {}

  public static hero: Hero | null = null
  public static level: Level = null as unknown as Level

  public static depth = 0
  public static gold = 0
  // Reason of death
  public static resultDescription = ''

  public static chapters = new Set<number>()

  // Quest-item bookkeeping: how many of each guaranteed item have spawned.
  public static potionOfStrength = 0
  public static scrollsOfUpgrade = 0
  public static scrollsOfEnchantment = 0
  public static dewVial = false

  public static nightMode = false

  /** Upstream `SparseArray<ArrayList<Item>>`: items fallen through a chasm, by the depth they land on. */
  public static droppedItems = new Map<number, Item[]>()

  /** Starts a new run for `StartScene.curClass`. */
  public static init(): void {
    Dungeon.modsLoaded = []
    Dungeon.challenges = PixelDungeon.challenges()

    Actor.clear()

    PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)

    Dungeon.seed = Seed.forNewRun()
    Random.withSeed(Random.deriveSeed(Dungeon.seed, Seed.PART_ITEM_NAMES), () => {
      late.Scroll.initLabels()
      late.Potion.initColors()
      late.Wand.initWoods()
      late.Ring.initGems()
    })

    Statistics.reset()
    Journal.reset()

    Dungeon.depth = 0
    Dungeon.gold = 0

    Dungeon.droppedItems = new Map<number, Item[]>()

    Dungeon.potionOfStrength = 0
    Dungeon.scrollsOfUpgrade = 0
    Dungeon.scrollsOfEnchantment = 0
    Dungeon.dewVial = true

    Dungeon.chapters = new Set<number>()

    late.Ghost.Quest.reset()
    late.Wandmaker.Quest.reset()
    late.Blacksmith.Quest.reset()
    late.Imp.Quest.reset()

    late.Room.SPECIALS.splice(0, late.Room.SPECIALS.length, ...late.Room.SPECIALS_ORDER)
    Random.withSeed(Random.deriveSeed(Dungeon.seed, Seed.PART_SPECIAL_ROOMS), () => late.Room.shuffleTypes())

    late.QuickSlot.primaryValue = null
    late.QuickSlot.secondaryValue = null

    Dungeon.hero = new late.Hero()
    Dungeon.hero.live()

    Badges.reset()

    // StartScene comes through `late`: the real class picker pulls in half
    // the game (badges, windows, InterlevelScene), and Dungeon sits inside
    // Actor's own import graph, so a direct import catches Buff mid-definition.
    late.HeroClasses.initHero(late.StartScene.curClass as HeroClass, Dungeon.hero)
  }

  public static challenges = 0

  /**
   * Web addition (PORTING.md, "Divergences"): the run's seed. The floors, the
   * item names and the special rooms' order are drawn from it (Seed).
   */
  public static seed = 0
  /**
   * Mods the loaded game was played with: a save keeps needing them even if
   * they now come as dev mods, which saves do not otherwise record.
   */
  public static modsLoaded: readonly string[] = []

  /**
   * Cells the hero can currently see. Upstream sizes it in a static
   * initialiser (`new boolean[Level.LENGTH]`); here that read would land inside
   * the Actor/Char/Level cycle, so `clearVisible` sizes it on first use.
   */
  public static visible: boolean[] = []

  /** Upstream `Arrays.fill( visible, false )`, sizing the array first. */
  private static clearVisible(): void {
    if (Dungeon.visible.length !== Level.LENGTH) {
      Dungeon.visible = new Array<boolean>(Level.LENGTH)
    }
    Dungeon.visible.fill(false)
  }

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
    if (Dungeon.visible.length !== Level.LENGTH) {
      // A restored game reaches here without passing newLevel or resetLevel.
      Dungeon.clearVisible()
    }
    for (let i = 0; i < Dungeon.visible.length; i++) {
      Dungeon.visible[i] = Level.fieldOfView[i]
    }

    BArray.or(Dungeon.level.visited, Dungeon.visible, Dungeon.level.visited)

    GameScene.afterObserve()
  }

  /**
   * The run is lost. `desc` is the line the rankings table will show.
   *
   * A hero carrying an ankh is not submitted here: WndResurrect does it, and
   * only once he turns the offer down.
   */
  public static fail(desc: string): void {
    Dungeon.resultDescription = desc

    // Ankh and Rankings both come through `late`: Ankh extends Item and
    // Rankings imports Dungeon, so either one imported here is a cycle.
    const Ankh = optionalLate('Ankh')
    const carried = Ankh === null ? null : (Dungeon.hero?.belongings.getItem(Ankh) ?? null)
    if (carried === null) {
      late.Rankings.submit(false)
    }
  }

  /** The run is won: everything carried is identified and the score doubles. */
  public static win(desc: string): void {
    Dungeon.hero?.belongings.identify()

    if (Dungeon.challenges !== 0) {
      late.Badges.validateChampion()
    }

    Dungeon.resultDescription = desc
    late.Rankings.submit(true)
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

    // A lit hero keeps his wider view across the stairs. Light comes through
    // `late`: it imports Dungeon to read the level's own range.
    const Light = optionalLate('Light')
    const light = Light === null ? null : hero.buff(Light)
    hero.viewDistance =
      Light === null || light === null ? level.viewDistance : Math.max(Light.DISTANCE, level.viewDistance)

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

  public static dropToChasm(item: Item): void {
    const depth = Dungeon.depth + 1
    let dropped = Dungeon.droppedItems.get(depth)
    if (dropped === undefined) {
      Dungeon.droppedItems.set(depth, (dropped = []))
    }
    dropped.push(item)
  }

  /** The next step *away* from `from`, for a fleeing creature. */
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

  private static readonly VERSION = 'version'
  private static readonly CHALLENGES = 'challenges'
  private static readonly SEED = 'seed'
  /** Web addition: the mods the game is played with (content/Mods). */
  private static readonly MODS = 'mods'
  private static readonly HERO = 'hero'
  private static readonly GOLD = 'gold'
  private static readonly DEPTH = 'depth'
  private static readonly LEVEL = 'level'
  private static readonly DROPPED = 'dropped%d'
  private static readonly POS = 'potionsOfStrength'
  private static readonly SOU = 'scrollsOfEnhancement'
  private static readonly SOE = 'scrollsOfEnchantment'
  private static readonly DV = 'dewVial'
  private static readonly CHAPTERS = 'chapters'
  private static readonly QUESTS = 'quests'
  private static readonly BADGES = 'badges'

  /** Builds the next floor down; below depth 26 there is only a dead end. */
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

    Dungeon.clearVisible()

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
      case 6:
      case 7:
      case 8:
      case 9:
        level = new late.PrisonLevel()
        break
      case 10:
        level = new late.PrisonBossLevel()
        break
      case 11:
      case 12:
      case 13:
      case 14:
        level = new late.CavesLevel()
        break
      case 15:
        level = new late.CavesBossLevel()
        break
      case 16:
      case 17:
      case 18:
      case 19:
        level = new late.CityLevel()
        break
      case 20:
        level = new late.CityBossLevel()
        break
      case 21:
        level = new late.LastShopLevel()
        break
      case 22:
      case 23:
      case 24:
        level = new late.HallsLevel()
        break
      case 25:
        level = new late.HallsBossLevel()
        break
      case 26:
        level = new late.LastLevel()
        break
      default:
        // Below the last floor: a dead end, and the record does not count it.
        level = new late.DeadEndLevel()
        Statistics.deepestFloor--
    }

    // Each floor draws from its own seed, so what happens between floors --
    // a fight, a particle -- leaves it as it would have been.
    Random.withSeed(Random.deriveSeed(Dungeon.seed, Dungeon.depth), () => level.create())

    Statistics.qualifiedForNoKilling = !Dungeon.bossLevel()

    return level
  }

  public static resetLevel(): void {
    Actor.clear()

    Dungeon.clearVisible()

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

  public static saveGame(fileName: string): void {
    const hero = Dungeon.hero as Hero
    try {
      const bundle = new Bundle()

      bundle.put(Dungeon.VERSION, Game.version)
      bundle.put(Dungeon.CHALLENGES, Dungeon.challenges)
      bundle.put(Dungeon.SEED, Dungeon.seed)
      bundle.put(Dungeon.MODS, [...new Set([...Dungeon.modsLoaded, ...Mods.active()])])
      bundle.put(Dungeon.HERO, hero)
      bundle.put(Dungeon.GOLD, Dungeon.gold)
      bundle.put(Dungeon.DEPTH, Dungeon.depth)

      for (const [d, items] of Dungeon.droppedItems) {
        bundle.put(Utils.format(Dungeon.DROPPED, d), items)
      }

      bundle.put(Dungeon.POS, Dungeon.potionOfStrength)
      bundle.put(Dungeon.SOU, Dungeon.scrollsOfUpgrade)
      bundle.put(Dungeon.SOE, Dungeon.scrollsOfEnchantment)
      bundle.put(Dungeon.DV, Dungeon.dewVial)

      bundle.put(Dungeon.CHAPTERS, [...Dungeon.chapters])

      const quests = new Bundle()
      late.Ghost.Quest.storeInBundle(quests)
      late.Wandmaker.Quest.storeInBundle(quests)
      late.Blacksmith.Quest.storeInBundle(quests)
      late.Imp.Quest.storeInBundle(quests)
      bundle.put(Dungeon.QUESTS, quests)

      late.Room.storeRoomsInBundle(bundle)

      Statistics.storeInBundle(bundle)
      Journal.storeInBundle(bundle)

      late.QuickSlot.save(bundle)

      late.Scroll.save(bundle)
      late.Potion.save(bundle)
      late.Wand.save(bundle)
      late.Ring.save(bundle)

      const badges = new Bundle()
      Badges.saveLocal(badges)
      bundle.put(Dungeon.BADGES, badges)

      writeFile(fileName, Bundle.write(bundle))
    } catch (e) {
      // Upstream swallows the failure and forgets what it knew about the save.
      console.error(e)
      GamesInProgress.setUnknown(hero.heroClass)
    }
  }

  public static saveAll(): void {
    const hero = Dungeon.hero as Hero
    if (hero.isAlive()) {
      Actor.fixTime()
      Dungeon.saveGame(Dungeon.gameFile(hero.heroClass))
      Dungeon.saveLevel()

      GamesInProgress.set(hero.heroClass, Dungeon.depth, hero.lvl, Dungeon.challenges !== 0)
    } else {
      // Leaving the game with the ankh's offer still open is an answer: the
      // run ends. Both come through `late` -- Hero is the actor graph's root,
      // and the window reaches back into it.
      const wnd = optionalLate('WndResurrect')
      if (wnd !== null && wnd.instance !== null) {
        wnd.instance.hide()
        late.Hero.reallyDie(wnd.causeOfDeath)
      }
    }
  }

  /** Upstream `loadGame( HeroClass )`: the full load that continues a run. */
  public static loadGame(cl: HeroClass): void {
    Dungeon.loadGameFile(Dungeon.gameFile(cl), true)
  }

  /**
   * Upstream `loadGame( String fileName, boolean fullLoad )`. A partial load
   * reads a finished game back for the rankings, so it skips what only a run
   * in progress needs.
   */
  /** The mods a saved game was played with; none, for one from before mods. */
  public static modsOf(bundle: Bundle): string[] {
    return bundle.contains(Dungeon.MODS) ? (bundle.getStringArray(Dungeon.MODS) ?? []) : []
  }

  public static loadGameFile(fileName: string, fullLoad = false): void {
    const bundle = Dungeon.gameBundle(fileName)

    // A game played with mods needs them on: what they add is in the save.
    const present = Mods.present()
    const needed = Dungeon.modsOf(bundle)
    const missing = needed.filter((id) => !present.includes(id))
    if (missing.length > 0) {
      throw new MissingModsError(missing)
    }
    Dungeon.modsLoaded = needed

    Dungeon.challenges = bundle.getInt(Dungeon.CHALLENGES)
    // A save from upstream, or from before seeds, carries none: its floors
    // still to come take a fresh one.
    Dungeon.seed = bundle.contains(Dungeon.SEED) ? bundle.getInt(Dungeon.SEED) : Random.newSeed()

    Dungeon.level = null as unknown as Level
    Dungeon.depth = -1

    if (fullLoad) {
      PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)
    }

    late.Scroll.restore(bundle)
    late.Potion.restore(bundle)
    late.Wand.restore(bundle)
    late.Ring.restore(bundle)

    Dungeon.potionOfStrength = bundle.getInt(Dungeon.POS)
    Dungeon.scrollsOfUpgrade = bundle.getInt(Dungeon.SOU)
    Dungeon.scrollsOfEnchantment = bundle.getInt(Dungeon.SOE)
    Dungeon.dewVial = bundle.getBoolean(Dungeon.DV)

    if (fullLoad) {
      Dungeon.chapters = new Set<number>()
      const ids = bundle.getIntArray(Dungeon.CHAPTERS)
      if (ids !== null) {
        for (const id of ids) {
          Dungeon.chapters.add(id)
        }
      }

      const quests = bundle.getBundle(Dungeon.QUESTS)
      if (!quests.isNull()) {
        late.Ghost.Quest.restoreFromBundle(quests)
        late.Wandmaker.Quest.restoreFromBundle(quests)
        late.Blacksmith.Quest.restoreFromBundle(quests)
        late.Imp.Quest.restoreFromBundle(quests)
      } else {
        late.Ghost.Quest.reset()
        late.Wandmaker.Quest.reset()
        late.Blacksmith.Quest.reset()
        late.Imp.Quest.reset()
      }

      late.Room.restoreRoomsFromBundle(bundle)
    }

    const badges = bundle.getBundle(Dungeon.BADGES)
    if (!badges.isNull()) {
      Badges.loadLocal(badges)
    } else {
      Badges.reset()
    }

    late.QuickSlot.restore(bundle)

    // Upstream reads the version and ignores it.
    bundle.getString(Dungeon.VERSION)

    Dungeon.hero = null
    Dungeon.hero = bundle.get(Dungeon.HERO) as Hero

    late.QuickSlot.compress()

    Dungeon.gold = bundle.getInt(Dungeon.GOLD)
    Dungeon.depth = bundle.getInt(Dungeon.DEPTH)

    Statistics.restoreFromBundle(bundle)
    Journal.restoreFromBundle(bundle)

    Dungeon.droppedItems = new Map<number, Item[]>()
    for (let i = 2; i <= Statistics.deepestFloor + 1; i++) {
      const dropped: Item[] = []
      for (const b of bundle.getCollection(Utils.format(Dungeon.DROPPED, i)) as Bundlable[]) {
        dropped.push(b as Item)
      }
      if (dropped.length > 0) {
        Dungeon.droppedItems.set(i, dropped)
      }
    }
  }

  public static deleteGame(cl: HeroClass, deleteLevels: boolean): void {
    deleteFile(Dungeon.gameFile(cl))

    if (deleteLevels) {
      let depth = 1
      while (deleteFile(Utils.format(Dungeon.depthFile(cl), depth))) {
        depth++
      }
    }

    GamesInProgress.delete(cl)
  }

  /** Throws FileNotFoundError when there is no such save, as upstream's stream does. */
  public static gameBundle(fileName: string): Bundle {
    const bundle = Bundle.read(readFile(fileName))
    if (bundle === null) {
      throw new Error(`Dungeon.gameBundle: ${fileName} is not a bundle`)
    }
    return bundle
  }

  public static preview(info: Info, bundle: Bundle): void {
    info.depth = bundle.getInt(Dungeon.DEPTH)
    info.challenges = bundle.getInt(Dungeon.CHALLENGES) !== 0
    if (info.depth === -1) {
      info.depth = bundle.getInt('maxDepth') // FIXME
    }
    late.Hero.preview(info, bundle.getBundle(Dungeon.HERO))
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
