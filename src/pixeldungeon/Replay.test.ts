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

import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { initFiles, listFiles, readFile, resetFilesForTests, useMemoryFiles, writeFile } from '@/java/files'
import { Lockstep, type InputEvent } from '@/watabou/input/Lockstep'
import { Game } from '@/watabou/noosa/Game'
import { Preferences } from './Preferences'
import { Player, Replay, type ReplayDoc, type ReplayHost } from './Replay'

let state: string
let seed: number
let nightNow: boolean
let continued: number
const host: ReplayHost = {
  heroClass: () => 'MAGE',
  seed: () => seed,
  depth: () => 3,
  challenges: () => 0,
  noStory: () => false,
  mods: () => ['kn'],
  prefs: () => ({ zoom: '1' }),
  gameFile: (cl) => cl.toLowerCase() + '.dat',
  daily: () => null,
  state: () => state,
  result: () => 'Killed by a rat on level 3',
  isNight: () => nightNow,
  setNight: (answer) => {
    host.isNight = answer
  },
}
const realNight = host.isNight

/** Runs frames up to `frame`, applying `events` at the frames given. */
function playTo(frame: number, events: [number, InputEvent][] = []): InputEvent[] {
  const applied: InputEvent[] = []
  while (Lockstep.frame < frame) {
    for (const [at, e] of events) {
      if (at === Lockstep.frame) {
        Lockstep.push(e)
      }
    }
    for (const e of Lockstep.eventsNow()) {
      Lockstep.apply(e, (ev) => applied.push(ev))
    }
    Lockstep.frame++
  }
  return applied
}

beforeEach(() => {
  resetFilesForTests()
  Lockstep.resetForTests()
  Replay.resetForTests()
  host.isNight = realNight
  state = 'a'
  seed = 4242
  nightNow = false
  continued = 0
  Replay.install(host)
  Player.continueRun = () => continued++
  writeFile('badges.dat', '{"badges":["MASTERY_MAGE"]}')
})

afterEach(() => {
  Replay.resetForTests()
  Lockstep.resetForTests()
  resetFilesForTests()
  Preferences.overlay = null
  Game.fixedSize = null
})

/** A run of two sessions: begun, saved twice, then carried on in another page. */
function recordTwoSessions(): ReplayDoc {
  Lockstep.frame = 100
  Replay.onInterlevel('DESCEND', true)
  playTo(110, [
    [103, ['k', 22, 1]],
    [104, ['k', 22, 0]],
  ])
  nightNow = true
  host.isNight()
  Replay.onSave('mage.dat')
  playTo(130, [[120, ['d', 1, 5, 5]]])
  state = 'b'
  Replay.onSave('mage.dat')
  playTo(140, [[135, ['k', 62, 1]]]) // after the last save: never reaches the next page
  // Another page: the run carried on from its save.
  Lockstep.frame = 500
  Replay.onInterlevel('CONTINUE', false)
  playTo(520, [[507, ['u', 1]]])
  return JSON.parse(JSON.stringify(Replay.current())) as ReplayDoc
}

describe('recording', () => {
  it("keeps each session's events at its own frames, beside the save", () => {
    const doc = recordTwoSessions()
    expect(doc).toMatchObject({ format: Replay.FORMAT, heroClass: 'MAGE', seed: 4242, mods: ['kn'] })
    expect(doc.files).toEqual({ 'badges.dat': '{"badges":["MASTERY_MAGE"]}' })
    expect(doc.sessions.map((s) => s.kind)).toEqual(['new', 'continue'])
    expect(doc.sessions[0]!.events.slice(0, 3)).toEqual([
      [3, 'k', 22, 1],
      [4, 'k', 22, 0],
      [20, 'd', 1, 5, 5],
    ])
    expect(doc.sessions[0]!.nights).toEqual([true])
    expect(doc.sessions[0]!.checks).toEqual([
      [10, 'a'],
      [30, 'b'],
    ])
    expect(doc.sessions[1]!.events).toEqual([[7, 'u', 1]])
    expect(doc.sessions[1]!.frames).toBe(20)
    expect(listFiles()).toContain('mage.dat.replay')
  })

  it('takes the seed the run got, after the recording began, even before any save', () => {
    seed = 0
    Replay.onInterlevel('DESCEND', true)
    seed = 777 // Dungeon.init, inside the descent
    playTo(5, [[2, ['k', 22, 1]]])
    expect(Replay.current()!.seed).toBe(777)
  })

  it("marks a daily challenge's run with its day", () => {
    host.daily = () => '2026-12-30'
    Replay.onInterlevel('DESCEND', true)
    expect(Replay.current()!.daily).toBe('2026-12-30')
    host.daily = () => null
    Replay.onInterlevel('DESCEND', true)
    expect(Replay.current()!.daily).toBeUndefined()
  })

  it("leaves a run begun before replays unrecorded, and another class's saves alone", () => {
    Replay.onInterlevel('CONTINUE', false)
    expect(Replay.recording()).toBe(false)
    expect(Replay.current()).toBeNull()
    Replay.onInterlevel('DESCEND', true)
    Replay.onSave('warrior.dat')
    expect(listFiles()).not.toContain('warrior.dat.replay')
  })

  it('keeps a run that ended as the last, how it ended and all, and drops its file', () => {
    recordTwoSessions()
    Replay.onDelete('mage.dat')
    expect(listFiles()).not.toContain('mage.dat.replay')
    expect(Replay.recording()).toBe(false)
    const last = Replay.last()!
    expect(last).toMatchObject({ result: 'Killed by a rat on level 3', depth: 3, seed: 4242 })
    expect(last.sessions).toHaveLength(2)
  })

  it('learns how a run ended when it is ranked after its save went', () => {
    host.daily = () => '2026-12-30'
    Replay.onInterlevel('DESCEND', true)
    playTo(5)
    const result = host.result
    host.result = () => '' // killed by a mob: the save goes before the run is failed
    Replay.onDelete('mage.dat')
    host.result = result
    expect(Replay.last()!.result).toBe('')
    expect(Replay.onRanked()!.daily).toBe('2026-12-30')
    expect(Replay.last()!.result).toBe('Killed by a rat on level 3')
    // A run ranked while still recorded (the ankh's refusal, a win) is the live one.
    Replay.onInterlevel('DESCEND', true)
    expect(Replay.onRanked()).toBe(Replay.current())
  })

  it('refuses what is not a replay it can play', () => {
    expect(() => Replay.parse('nope')).toThrow(/not a Pixel Dungeon replay/)
    expect(() => Replay.parse('{"format":"other"}')).toThrow(/not a Pixel Dungeon replay/)
    expect(() => Replay.parse(JSON.stringify({ format: Replay.FORMAT, version: 2 }))).toThrow(/newer version/)
    expect(() => Replay.parse(JSON.stringify({ format: Replay.FORMAT, version: 1, sessions: [] }))).toThrow(
      /damaged/,
    )
  })
})

describe('playing back', () => {
  it("plays each session's events at their frames, answers night as recorded, and carries on where it did", () => {
    const doc = recordTwoSessions()
    Replay.resetForTests()
    Lockstep.frame = 0
    Player.begin(doc, host)
    expect(Game.fixedSize).toEqual(doc.sessions[0]!.screen)
    expect(Preferences.overlay!.get('zoom')).toBe('1')
    // Nothing until the run's first descent begins.
    expect(playTo(5)).toEqual([])
    Player.onInterlevel('DESCEND')
    const first = playTo(15)
    expect(first).toEqual([
      ['k', 22, 1],
      ['k', 22, 0],
    ])
    expect(host.isNight()).toBe(true)
    state = 'a'
    Replay.onSave('mage.dat')
    expect(playTo(35)).toEqual([['d', 1, 5, 5]])
    state = 'b'
    Replay.onSave('mage.dat')
    // The last save of the session: the next is begun at the next frame, and
    // what came after the save in the recording never plays.
    expect(continued).toBe(0)
    expect(playTo(50)).toEqual([])
    expect(continued).toBe(1)
    Player.onInterlevel('CONTINUE')
    const start = Lockstep.frame
    expect(playTo(start + 10)).toEqual([['u', 1]])
    expect(Player.status()).toMatchObject({ session: 1, outOfStep: null, finished: false })
    playTo(start + 25)
    expect(Player.status()).toMatchObject({ finished: true, frame: 20 })
  })

  it('says where play went another way than recorded', () => {
    const doc = recordTwoSessions()
    Replay.resetForTests()
    Player.begin(doc, host)
    Player.onInterlevel('DESCEND')
    playTo(Lockstep.frame + 10)
    state = 'something else'
    Replay.onSave('mage.dat')
    expect(Player.status().outOfStep).toMatch(/session 1, frame 10/)
  })

  it("keeps the player's files and settings as they were", async () => {
    const puts: string[] = []
    resetFilesForTests()
    await initFiles({
      loadAll: async () => new Map([['mage.dat', 'mine']]),
      put: async (n) => void puts.push(n),
      remove: async () => {},
    })
    useMemoryFiles({ 'badges.dat': 'theirs' })
    writeFile('mage.dat', 'replayed')
    expect(puts).toEqual([])
    expect(readFile('mage.dat')).toBe('replayed')
    expect(readFile('badges.dat')).toBe('theirs')
    Preferences.overlay = new Map([['zoom', '2']])
    Preferences.INSTANCE.putInt('zoom', 3)
    expect(Preferences.INSTANCE.getInt('zoom', 0)).toBe(3)
    expect(Preferences.overlay.get('zoom')).toBe('3')
  })
})
