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

import { registerClass } from '@/java/registry'
import { readFile, writeFile, deleteFile } from '@/java/files'
import { Bundle, type Bundlable } from '@/watabou/utils/Bundle'
import { Badges } from '@/pixeldungeon/Badges'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Statistics } from '@/pixeldungeon/Statistics'
import type { HeroClass } from '@/pixeldungeon/actors/hero/HeroClass'
import { bindLate, late } from '@/pixeldungeon/late'
import { Utils } from '@/pixeldungeon/utils/Utils'
import { Mods } from '@/pixeldungeon/content/Mods'

/**
 * One finished run, as the rankings table remembers it.
 *
 * Upstream this is `Rankings.Record`, a *static* nested class, so it is
 * registered under `Rankings$Record` -- the same shape as `Journal$Record`.
 */
export class Record implements Bundlable {
  private static readonly REASON = 'reason'
  private static readonly WIN = 'win'
  private static readonly SCORE = 'score'
  private static readonly TIER = 'tier'
  private static readonly GAME = 'gameFile'
  /** Web addition: the mods the run was played with (content/Mods). */
  private static readonly MODS = 'mods'

  public info = ''
  public win = false

  public heroClass: HeroClass = 'ROGUE'
  public armorTier = 0

  public score = 0

  public gameFile = ''

  public mods: string[] = []

  public restoreFromBundle(bundle: Bundle): void {
    this.info = bundle.getString(Record.REASON)
    this.win = bundle.getBoolean(Record.WIN)
    this.score = bundle.getInt(Record.SCORE)

    // A record outlives the mod whose class it was: keep the name it had.
    this.heroClass = late.HeroClasses.restoreLoose(bundle)
    this.armorTier = bundle.getInt(Record.TIER)

    this.gameFile = bundle.getString(Record.GAME)
    this.mods = bundle.contains(Record.MODS) ? (bundle.getStringArray(Record.MODS) ?? []) : []
  }

  public storeInBundle(bundle: Bundle): void {
    bundle.put(Record.REASON, this.info)
    bundle.put(Record.WIN, this.win)
    bundle.put(Record.SCORE, this.score)

    late.HeroClasses.storeInBundle(this.heroClass, bundle)
    bundle.put(Record.TIER, this.armorTier)

    bundle.put(Record.GAME, this.gameFile)
    if (this.mods.length > 0) {
      bundle.put(Record.MODS, this.mods)
    }
  }
}

/**
 * The table of finished runs, best six kept.
 *
 * Upstream this is a single-constant enum -- Java's idiom for a singleton --
 * reached as `Rankings.INSTANCE`. Here it is a class of statics, with
 * `Rankings.INSTANCE` kept as an alias so the upstream call shape still reads
 * the same at its twenty-odd call sites.
 */
export class Rankings {
  private constructor() {}

  public static readonly TABLE_SIZE = 6

  public static readonly RANKINGS_FILE = 'rankings.dat'
  public static readonly DETAILS_FILE = 'game_%d.dat'

  public static records: Record[] | null = null
  public static lastRecord = 0
  public static totalNumber = 0
  public static wonNumber = 0

  /** Upstream's `Rankings.INSTANCE`; the singleton is the class itself here. */
  public static get INSTANCE(): typeof Rankings {
    return Rankings
  }

  /** Told of each finished run's record, and how deep it went. */
  public static onSubmit: ((rec: Record, depth: number) => void) | null = null

  public static submit(win: boolean): void {
    Rankings.load()
    const records = Rankings.records as Record[]

    const hero = Dungeon.hero
    if (hero === null) {
      return
    }

    const rec = new Record()

    rec.info = Dungeon.resultDescription
    rec.win = win
    rec.heroClass = hero.heroClass
    rec.armorTier = hero.tier()
    rec.score = Rankings.score(win)
    rec.mods = [...Mods.active()]

    // Upstream stamps the file with SystemTime.now, the millisecond clock read
    // once a frame. There is no such clock here, and the value is only ever a
    // unique name, so the wall clock serves.
    const gameFile = Utils.format(Rankings.DETAILS_FILE, Date.now())
    try {
      Dungeon.saveGame(gameFile)
      rec.gameFile = gameFile
    } catch {
      rec.gameFile = ''
    }

    records.push(rec)

    // Upstream sorts on signum(rhs.score - lhs.score): highest score first.
    records.sort((lhs, rhs) => Math.sign(rhs.score - lhs.score))

    Rankings.lastRecord = records.indexOf(rec)
    const size = records.length
    if (size > Rankings.TABLE_SIZE) {
      // The new record is kept even when it is the worst: the one above it goes
      // instead, so the player always sees where his last run landed.
      let removedGame: Record
      if (Rankings.lastRecord === size - 1) {
        removedGame = records.splice(size - 2, 1)[0]
        Rankings.lastRecord--
      } else {
        removedGame = records.splice(size - 1, 1)[0]
      }

      if (removedGame.gameFile.length > 0) {
        deleteFile(removedGame.gameFile)
      }
    }

    Rankings.totalNumber++
    if (win) {
      Rankings.wonNumber++
    }

    // Web addition (PORTING.md, "Replays"): the daily challenge's best.
    Rankings.onSubmit?.(rec, Statistics.deepestFloor)

    Badges.validateGamesPlayed()

    Rankings.save()
  }

  private static score(win: boolean): number {
    const hero = Dungeon.hero
    const lvl = hero === null ? 0 : hero.lvl
    return (Statistics.goldCollected + lvl * Statistics.deepestFloor * 100) * (win ? 2 : 1)
  }

  private static readonly RECORDS = 'records'
  private static readonly LATEST = 'latest'
  private static readonly TOTAL = 'total'
  private static readonly WON = 'won'

  public static save(): void {
    const bundle = new Bundle()
    bundle.put(Rankings.RECORDS, Rankings.records ?? [])
    bundle.put(Rankings.LATEST, Rankings.lastRecord)
    bundle.put(Rankings.TOTAL, Rankings.totalNumber)
    bundle.put(Rankings.WON, Rankings.wonNumber)

    // Upstream swallows every failure here, and so does this.
    try {
      writeFile(Rankings.RANKINGS_FILE, Bundle.write(bundle))
    } catch {
      /* empty */
    }
  }

  public static load(): void {
    if (Rankings.records !== null) {
      return
    }

    const records: Record[] = []
    Rankings.records = records

    try {
      const bundle = Bundle.read(readFile(Rankings.RANKINGS_FILE))
      if (bundle === null) {
        return
      }

      for (const record of bundle.getCollection(Rankings.RECORDS)) {
        records.push(record as Record)
      }
      Rankings.lastRecord = bundle.getInt(Rankings.LATEST)

      Rankings.totalNumber = bundle.getInt(Rankings.TOTAL)
      if (Rankings.totalNumber === 0) {
        Rankings.totalNumber = records.length
      }

      Rankings.wonNumber = bundle.getInt(Rankings.WON)
      if (Rankings.wonNumber === 0) {
        for (const rec of records) {
          if (rec.win) {
            Rankings.wonNumber++
          }
        }
      }
    } catch {
      /* empty */
    }
  }
}

bindLate('Rankings', Rankings)
registerClass('com.watabou.pixeldungeon.Rankings$Record', Record)
