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

import { flushFiles } from '@/java/files'
import { Lockstep } from '@/watabou/input/Lockstep'
import { Game } from '@/watabou/noosa/Game'
import type { HeroClass } from '@/pixeldungeon/actors/hero/HeroClass'
import { Mods } from '@/pixeldungeon/content/Mods'
import { Daily } from '@/pixeldungeon/Daily'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { PixelDungeon } from '@/pixeldungeon/PixelDungeon'
import { Preferences } from '@/pixeldungeon/Preferences'
import { Rankings } from '@/pixeldungeon/Rankings'
import { Player, Replay, type ReplayDoc } from '@/pixeldungeon/Replay'
import { InterlevelScene } from '@/pixeldungeon/scenes/InterlevelScene'
import { StartScene } from '@/pixeldungeon/scenes/StartScene'
import { Seed } from '@/pixeldungeon/Seed'

/** Connects the recorder to the game: what it reads, and where it is told. */
export function installReplays(): void {
  const night = Dungeon.isNight
  Replay.install({
    heroClass: () => String(StartScene.curClass ?? Dungeon.hero?.heroClass ?? ''),
    seed: () => Dungeon.seed,
    depth: () => Dungeon.depth,
    challenges: () => PixelDungeon.challenges(),
    noStory: () => InterlevelScene.noStory,
    mods: () => [...Mods.active()],
    prefs: () => Preferences.snapshot(),
    gameFile: (cl) => Dungeon.gameFile(cl as HeroClass),
    daily: () => Daily.take(),
    state: () => Replay.hash(`${Replay.bundled('hero', Dungeon.hero)}|${Dungeon.depth}|${Dungeon.gold}`),
    result: () => Dungeon.resultDescription,
    isNight: night,
    setNight: (answer) => {
      Dungeon.isNight = answer
    },
  })
  Dungeon.onSaved = (file) => Replay.onSave(file)
  Dungeon.onDeleted = (file) => Replay.onDelete(file)
  InterlevelScene.onCreate = (mode, newRun) => Replay.onInterlevel(mode, newRun)
  Rankings.onSubmit = (rec, depth) => {
    const day = Replay.onRanked()?.daily
    if (day !== undefined) {
      Daily.record(day, { score: rec.score, heroClass: String(rec.heroClass), depth, win: rec.win })
    }
  }
  Player.continueRun = () => {
    InterlevelScene.mode = 'CONTINUE'
    Game.switchScene(InterlevelScene)
  }
}

/**
 * Sets the page up to play `doc`, before the game starts: its mods (which
 * must be installed), its files, settings, screen and seed, and the run's
 * first descent as the first scene. Returns why it cannot, or null.
 */
export async function beginReplay(doc: ReplayDoc): Promise<string | null> {
  const installed = Mods.installed().map((m) => m.mod.id)
  const missing = doc.mods.filter((id) => !installed.includes(id))
  if (missing.length > 0) {
    return `This replay was played with mods you do not have installed: ${missing.join(', ')}.`
  }
  const { failed } = await Mods.applyInstalled(doc.mods)
  if (failed.length > 0) {
    return `This replay's mods would not apply: ${failed.join(', ')}.`
  }
  Player.begin(doc, Replay.host)
  Preferences.overlay!.set(Preferences.KEY_CHALLENGES, String(doc.challenges))
  Seed.custom = doc.seed
  StartScene.curClass = doc.heroClass as HeroClass
  InterlevelScene.noStory = doc.noStory
  Dungeon.hero = null
  InterlevelScene.mode = 'DESCEND'
  return null
}

/** Keeps `doc` for the page's next start, and starts the page over to watch it. */
export async function watchReplay(json: string): Promise<void> {
  Replay.parse(json)
  const { writeFile } = await import('@/java/files')
  writeFile(Replay.WATCH, json)
  await flushFiles()
  const url = new URL(location.href)
  url.searchParams.set('replay', '')
  location.href = url.toString()
}

/** A replay, as a download: `pixel-dungeon-replay-warrior-2026-12-30.json`. */
export function downloadReplay(doc: ReplayDoc): void {
  const d = new Date()
  const pad = (n: number): string => String(n).padStart(2, '0')
  const name = `pixel-dungeon-replay-${doc.heroClass.toLowerCase().replace(/[^a-z0-9-]/g, '-')}-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`
  const url = URL.createObjectURL(new Blob([JSON.stringify(doc)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

/** The controls over a replay being watched: outside the game, which takes no input meanwhile. */
export function showReplayControls(): void {
  const bar = document.createElement('div')
  bar.style.cssText =
    'position:fixed;left:0;right:0;bottom:0;display:flex;gap:6px;align-items:center;justify-content:center;flex-wrap:wrap;padding:6px;background:rgba(0,0,0,.75);color:#fff;font:13px system-ui,sans-serif;z-index:10'
  const status = document.createElement('span')
  status.style.minWidth = '16em'
  const button = (label: string, onClick: () => void): HTMLButtonElement => {
    const b = document.createElement('button')
    b.textContent = label
    b.style.cssText = 'font:inherit;padding:2px 8px'
    b.addEventListener('click', onClick)
    bar.append(b)
    return b
  }
  let speed = 1
  const pause = button('Pause', () => {
    Lockstep.speed = Lockstep.speed === 0 ? speed : 0
    pause.textContent = Lockstep.speed === 0 ? 'Play' : 'Pause'
  })
  for (const s of [1, 2, 4, 8]) {
    button(`${s}×`, () => {
      speed = s
      Lockstep.speed = s
      pause.textContent = 'Pause'
    })
  }
  button('Exit replay', () => {
    const url = new URL(location.href)
    url.searchParams.delete('replay')
    location.href = url.toString()
  })
  bar.prepend(status)
  document.body.append(bar)
  const seconds = (frames: number): string => (frames / 60).toFixed(1)
  window.setInterval(() => {
    const st = Player.status()
    if (st.finished && Lockstep.speed !== 0) {
      Lockstep.speed = 0
      pause.textContent = 'Play'
    }
    const sessions = Player.doc!.sessions.length
    status.textContent =
      `Replay${sessions > 1 ? ` (part ${st.session + 1} of ${sessions})` : ''}: ${seconds(st.frame)} of ${seconds(st.frames)} s` +
      (st.finished ? ' -- the end' : '') +
      (st.outOfStep !== null ? ` -- out of step at ${st.outOfStep}` : '')
  }, 250)
}
