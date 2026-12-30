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

import { deleteFile, listFiles, readFile, useMemoryFiles, writeFile } from '@/java/files'
import { Lockstep, type InputEvent } from '@/watabou/input/Lockstep'
import { Game } from '@/watabou/noosa/Game'
import { Bundle, type Bundlable } from '@/watabou/utils/Bundle'
import { Preferences } from './Preferences'

/** An event, with the frame of its session it came at. */
export type ReplayEvent = [number, ...InputEvent]

/** One stretch of play in one page: a run begun, or a saved one carried on. */
export interface ReplaySession {
  kind: 'new' | 'continue'
  /** The screen it was played on: width, height, density. */
  screen: [number, number, number]
  /** The player's settings as it began (the layout, the keys). */
  prefs: Record<string, string>
  events: ReplayEvent[]
  /** What `Dungeon.isNight()` answered, in order. */
  nights: boolean[]
  /** Each save of the run in it: its frame, and a hash of the hero then. */
  checks: [number, string][]
  /** Frames it lasted, as far as it was recorded. */
  frames: number
}

export interface ReplayDoc {
  format: typeof Replay.FORMAT
  version: 1
  game: string
  heroClass: string
  seed: number
  challenges: number
  noStory: boolean
  /** The mods it was played with, which watching it needs installed. */
  mods: string[]
  /** The files play could read as it began: the badges (a mastery tome, unlocks). */
  files: Record<string, string>
  sessions: ReplaySession[]
  /** How it ended, once it has. */
  result?: string
  depth?: number
  /** The daily challenge's day, when the run was one. */
  daily?: string
}

/** What the game lends the recorder, set in `Replay.install` (no import cycles). */
export interface ReplayHost {
  heroClass(): string
  seed(): number
  depth(): number
  challenges(): number
  noStory(): boolean
  mods(): string[]
  prefs(): Record<string, string>
  gameFile(heroClass: string): string
  /** The daily challenge's day, when this new run is one (taken once). */
  daily(): string | null
  /** A hash of where play stands: the hero, the depth, the gold. */
  state(): string
  result(): string
  isNight: () => boolean
  setNight(answer: () => boolean): void
}

/**
 * Replays: every run recorded as it is played -- its seed, its settings, and
 * what the player did, frame by frame (Lockstep) -- in a small file kept
 * beside the save, to watch, share, or reproduce a bug with.
 *
 * Web addition (PORTING.md, "Replays"). A replay plays in its own start of
 * the page, with the recording's settings and screen, and its files in
 * memory alone: the player's saves and settings are left as they were.
 */
export class Replay {
  public static readonly FORMAT = 'pixel-dungeon-web-replay'
  /** The last run that ended, kept to download. */
  public static readonly LAST = 'replay-last.json'
  /** A replay to watch, kept for the page's next start. */
  public static readonly WATCH = 'replay-watch.json'

  public static host: ReplayHost
  private static doc: ReplayDoc | null = null
  /**
   * The run whose save was just deleted. A hero a mob kills dies (and the
   * save goes) before the run is failed and ranked, so how it ended comes
   * after: `onRanked` puts it in.
   */
  private static ended: ReplayDoc | null = null
  private static session: ReplaySession | null = null
  /** The frame its session began at. */
  private static start = 0

  public static install(host: ReplayHost): void {
    Replay.host = host
  }

  /** The file a run's recording is kept in, beside its save. */
  public static fileFor(gameFile: string): string {
    return gameFile + '.replay'
  }

  public static recording(): boolean {
    return Replay.doc !== null && !Player.playing
  }

  /**
   * The run's recording so far, to download; while one is watched, that one
   * (the game shows the same either way: a replay taps where the recording did).
   */
  public static current(): ReplayDoc | null {
    if (Player.playing) {
      return Player.doc
    }
    if (Replay.doc === null || Replay.session === null) {
      return null
    }
    Replay.session.frames = Lockstep.frame - Replay.start
    Replay.stamp()
    return Replay.doc
  }

  /**
   * The run's seed, into the recording: known only once the run has begun
   * (Dungeon.init), after the recording did. Taken whenever it goes out.
   */
  private static stamp(): void {
    if (Replay.doc !== null && Replay.doc.sessions.length > 0) {
      Replay.doc.seed = Replay.host.seed()
    }
  }

  /** The last run that ended, if one did since replays began. */
  public static last(): ReplayDoc | null {
    return listFiles().includes(Replay.LAST) ? Replay.parse(readFile(Replay.LAST)) : null
  }

  /** InterlevelScene's start: a run begins (`newRun`), or a saved one carries on. */
  public static onInterlevel(mode: string, newRun: boolean): void {
    if (Player.playing) {
      Player.onInterlevel(mode)
      return
    }
    if (mode === 'DESCEND' && newRun) {
      Replay.doc = {
        format: Replay.FORMAT,
        version: 1,
        game: Game.version,
        heroClass: Replay.host.heroClass(),
        seed: 0,
        challenges: Replay.host.challenges(),
        noStory: Replay.host.noStory(),
        mods: Replay.host.mods(),
        files: listFiles().includes('badges.dat') ? { 'badges.dat': readFile('badges.dat') } : {},
        sessions: [],
      }
      const daily = Replay.host.daily()
      if (daily !== null) {
        Replay.doc.daily = daily
      }
      Replay.begin('new')
    } else if (mode === 'CONTINUE') {
      const file = Replay.fileFor(Replay.host.gameFile(Replay.host.heroClass()))
      // A run begun before replays were has none: it goes unrecorded.
      Replay.doc = listFiles().includes(file) ? Replay.parse(readFile(file)) : null
      if (Replay.doc !== null) {
        Replay.begin('continue')
      } else {
        Replay.stop()
      }
    }
  }

  private static begin(kind: ReplaySession['kind']): void {
    Replay.ended = null
    const session: ReplaySession = {
      kind,
      screen: [Game.width, Game.height, Game.density],
      prefs: Replay.host.prefs(),
      events: [],
      nights: [],
      checks: [],
      frames: 0,
    }
    Replay.doc!.sessions.push(session)
    Replay.session = session
    Replay.start = Lockstep.frame
    Lockstep.recorder = (frame, e) => session.events.push([frame - Replay.start, ...e])
    const real = Replay.host.isNight
    Replay.host.setNight(() => {
      const answer = real()
      Replay.session?.nights.push(answer)
      return answer
    })
  }

  private static stop(): void {
    Replay.doc = null
    Replay.session = null
    Lockstep.recorder = null
    Replay.host.setNight(Replay.host.isNight)
  }

  /** Dungeon's save of a run's game file: the recording is kept beside it. */
  public static onSave(gameFile: string): void {
    if (Player.playing) {
      Player.onSave()
      return
    }
    const doc = Replay.doc
    const session = Replay.session
    if (doc === null || session === null || gameFile !== Replay.host.gameFile(doc.heroClass)) {
      return
    }
    Replay.stamp()
    session.checks.push([Lockstep.frame - Replay.start, Replay.host.state()])
    session.frames = Lockstep.frame - Replay.start
    writeFile(Replay.fileFor(gameFile), JSON.stringify(doc))
  }

  /** Dungeon's delete of a run's game file: a run that ended keeps its recording as the last. */
  public static onDelete(gameFile: string): void {
    const doc = Replay.doc
    if (
      doc !== null &&
      Replay.session !== null &&
      gameFile === Replay.host.gameFile(doc.heroClass) &&
      !Player.playing
    ) {
      Replay.session.frames = Lockstep.frame - Replay.start
      Replay.stamp()
      doc.result = Replay.host.result()
      doc.depth = Replay.host.depth()
      writeFile(Replay.LAST, JSON.stringify(doc))
      Replay.stop()
      Replay.ended = doc
    }
    if (listFiles().includes(Replay.fileFor(gameFile))) {
      deleteFile(Replay.fileFor(gameFile))
    }
  }

  /**
   * The run was ranked (Rankings.submit): its recording, live or just
   * ended -- the ended one given how it ended, which it may not have known
   * when its save went. Null while watching, or for an unrecorded run.
   */
  public static onRanked(): ReplayDoc | null {
    if (Player.playing) {
      return null
    }
    const ended = Replay.ended
    if (ended !== null) {
      ended.result = Replay.host.result()
      ended.depth = Replay.host.depth()
      writeFile(Replay.LAST, JSON.stringify(ended))
      return ended
    }
    return Replay.current()
  }

  /** A replay file, checked; throws an Error saying what is wrong. */
  public static parse(json: string): ReplayDoc {
    let doc: Partial<ReplayDoc>
    try {
      doc = JSON.parse(json) as Partial<ReplayDoc>
    } catch {
      throw new Error('This is not a Pixel Dungeon replay.')
    }
    if (typeof doc !== 'object' || doc === null || doc.format !== Replay.FORMAT) {
      throw new Error('This is not a Pixel Dungeon replay.')
    }
    if (doc.version !== 1) {
      throw new Error('This replay comes from a newer version of the game.')
    }
    if (!Array.isArray(doc.sessions) || doc.sessions.length === 0 || doc.sessions[0]!.kind !== 'new') {
      throw new Error('This replay is damaged.')
    }
    return doc as ReplayDoc
  }

  /** A short hash of `text` (FNV-1a), for the checks. */
  public static hash(text: string): string {
    let h = 0x811c9dc5
    for (let i = 0; i < text.length; i++) {
      h = Math.imul(h ^ text.charCodeAt(i), 0x01000193)
    }
    return (h >>> 0).toString(16).padStart(8, '0')
  }

  /** A bundle of `value`, as text: what a state hash is taken of. */
  public static bundled(key: string, value: Bundlable | null): string {
    const b = new Bundle()
    b.put(key, value)
    return Bundle.write(b)
  }

  /** Tests only. */
  public static resetForTests(): void {
    Replay.ended = null
    Replay.doc = null
    Replay.session = null
    Replay.start = 0
    Lockstep.recorder = null
    Player.resetForTests()
  }
}

/** Where a replay being watched stands, and what it found. */
export interface PlayerStatus {
  session: number
  frame: number
  frames: number
  finished: boolean
  /** The first frame play went another way than recorded; null while it has not. */
  outOfStep: string | null
}

/**
 * Plays a replay: its sessions in turn, each from where it began, the
 * recorded events at their frames. Ends where the recording does.
 */
export class Player {
  public static playing = false
  public static doc: ReplayDoc | null = null
  private static index = 0
  private static start = -1
  private static cursor = 0
  private static nights = 0
  private static saves = 0
  public static outOfStep: string | null = null
  /** Set by a session's last save: the next is begun at the next frame. */
  private static continuing = false
  /** Told when the replay moves to its next session (to rebuild the scene). */
  public static continueRun: () => void = () => {}

  /** The page starts as the replay's own: before the game does. */
  public static begin(doc: ReplayDoc, host: ReplayHost): void {
    Player.doc = doc
    Player.playing = true
    Lockstep.replaying = true
    useMemoryFiles(doc.files)
    Player.enter(0)
    Lockstep.source = (frame) => Player.eventsAt(frame)
    host.setNight(() => Player.session().nights[Player.nights++] ?? false)
  }

  public static session(): ReplaySession {
    return Player.doc!.sessions[Player.index]!
  }

  public static status(): PlayerStatus {
    const s = Player.session()
    const frame = Player.start < 0 ? 0 : Math.min(Lockstep.frame - Player.start, s.frames)
    return {
      session: Player.index,
      frame,
      frames: s.frames,
      finished: Player.index === Player.doc!.sessions.length - 1 && Player.start >= 0 && frame >= s.frames,
      outOfStep: Player.outOfStep,
    }
  }

  private static enter(index: number): void {
    Player.index = index
    Player.start = -1
    Player.cursor = 0
    Player.nights = 0
    Player.saves = 0
    const s = Player.session()
    Game.fixedSize = s.screen
    Preferences.overlay = new Map(Object.entries(s.prefs))
  }

  public static onInterlevel(mode: string): void {
    const want = Player.session().kind === 'new' ? 'DESCEND' : 'CONTINUE'
    if (Player.start < 0 && mode === want) {
      Player.start = Lockstep.frame
    }
  }

  private static eventsAt(frame: number): InputEvent[] {
    if (Player.continuing) {
      Player.continuing = false
      Player.continueRun()
    }
    if (Player.start < 0) {
      return []
    }
    const rel = frame - Player.start
    const events = Player.session().events
    const out: InputEvent[] = []
    while (Player.cursor < events.length && events[Player.cursor]![0] <= rel) {
      const [at, ...e] = events[Player.cursor]!
      if (at === rel) {
        out.push(e as unknown as InputEvent)
      }
      Player.cursor++
    }
    return out
  }

  /** The replay's own save: checked against the recording's, and the next session's start. */
  public static onSave(): void {
    const s = Player.session()
    const check = s.checks[Player.saves]
    Player.saves++
    const state = Replay.host.state()
    if (check !== undefined && check[1] !== state && Player.outOfStep === null) {
      Player.outOfStep = `session ${Player.index + 1}, frame ${Lockstep.frame - Player.start}`
    }
    // The last save of a session is where the next carried on from: at the
    // next frame's start, so nothing in this one (Main Menu's own switch)
    // overrules it.
    if (Player.saves === s.checks.length && Player.index < Player.doc!.sessions.length - 1) {
      Player.enter(Player.index + 1)
      Player.continuing = true
    }
  }

  /** Tests only. */
  public static resetForTests(): void {
    Player.playing = false
    Player.doc = null
    Player.index = 0
    Player.start = -1
    Player.cursor = 0
    Player.nights = 0
    Player.saves = 0
    Player.outOfStep = null
    Player.continuing = false
    Lockstep.replaying = false
    Lockstep.source = null
    Preferences.overlay = null
  }
}
