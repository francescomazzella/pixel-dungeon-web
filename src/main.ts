/*
 * Pixel Dungeon Web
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

import '@/pixeldungeon/registry'
import { TextureCache } from '@/watabou/gltextures/TextureCache'
import { Game } from '@/watabou/noosa/Game'
import { NoosaScript } from '@/watabou/noosa/NoosaScript'
import { gl } from '@/watabou/gl/context'
import { PathFinder } from '@/watabou/utils/PathFinder'
import { Actor } from '@/pixeldungeon/actors/Actor'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { ScrollKinds } from '@/pixeldungeon/items/scrolls/ScrollKinds'
import { PotionOfExperience } from '@/pixeldungeon/items/potions/PotionOfExperience'
import { PotionOfFrost } from '@/pixeldungeon/items/potions/PotionOfFrost'
import '@/pixeldungeon/items/potions/PotionKinds'
import { PotionOfHealing } from '@/pixeldungeon/items/potions/PotionOfHealing'
import { PotionOfInvisibility } from '@/pixeldungeon/items/potions/PotionOfInvisibility'
import { PotionOfLevitation } from '@/pixeldungeon/items/potions/PotionOfLevitation'
import { PotionOfLiquidFlame } from '@/pixeldungeon/items/potions/PotionOfLiquidFlame'
import { PotionOfMight } from '@/pixeldungeon/items/potions/PotionOfMight'
import { PotionOfMindVision } from '@/pixeldungeon/items/potions/PotionOfMindVision'
import { PotionOfParalyticGas } from '@/pixeldungeon/items/potions/PotionOfParalyticGas'
import { PotionOfPurity } from '@/pixeldungeon/items/potions/PotionOfPurity'
import { PotionOfStrength } from '@/pixeldungeon/items/potions/PotionOfStrength'
import { PotionOfToxicGas } from '@/pixeldungeon/items/potions/PotionOfToxicGas'
import { Statistics } from '@/pixeldungeon/Statistics'
import { GLog } from '@/pixeldungeon/utils/GLog'
import { Level } from '@/pixeldungeon/levels/Level'
import { PixelDungeon } from '@/pixeldungeon/PixelDungeon'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'
import { InterlevelScene } from '@/pixeldungeon/scenes/InterlevelScene'
import { TitleScene } from '@/pixeldungeon/scenes/TitleScene'
import { GamesInProgress } from '@/pixeldungeon/GamesInProgress'
import { deleteFile, flushFiles, initFiles, listFiles, readFile } from '@/java/files'
import { Preferences } from './pixeldungeon/Preferences'
import { SaveSync } from './pixeldungeon/SaveSync'
import { Player, Replay, type ReplayDoc } from './pixeldungeon/Replay'
import { Daily } from './pixeldungeon/Daily'
import { Content } from './pixeldungeon/content/Content'
import { Lockstep } from '@/watabou/input/Lockstep'
import { beginReplay, installReplays, showReplayControls, watchReplay } from './pixeldungeon/ReplayHost'
import { Strings } from './pixeldungeon/content/Strings'
import { ModError, Mods } from '@/pixeldungeon/content/Mods'
import { ModLink } from '@/pixeldungeon/content/ModLink'
import { Seed } from '@/pixeldungeon/Seed'
import { registerServiceWorker, showStartupFailure } from '@/web/platform'

/**
 * The entry point: preloads the assets and starts the game on TitleScene, as
 * upstream does.
 *
 * The keyboard shortcuts, the wheel zoom and the `window.PD` handle below are
 * demo and debugging scaffolding, not part of the port.
 */

const PRELOAD = [
  Assets.TILES_SEWERS,
  Assets.WATER_SEWERS,
  Assets.WARRIOR,
  Assets.MAGE,
  Assets.ROGUE,
  Assets.HUNTRESS,
  // Sewers bestiary: TextureCache.get is synchronous, so a mob's texture has to
  // be in the cache before its sprite is built.
  Assets.RAT,
  Assets.RATKING,
  Assets.SHEEP,
  Assets.BEE,
  Assets.GNOLL,
  Assets.CRAB,
  Assets.GOO,
  Assets.SWARM,
  Assets.SKELETON,
  Assets.THIEF,
  // Not in any spawn table -- the special rooms place these, and Heap.open
  // spawns the first two. A level carrying one still has to draw it.
  // The plants draw from one sheet, and a level can carry them from the
  // moment the first seed is thrown.
  Assets.PLANTS,
  Assets.MIMIC,
  Assets.WRAITH,
  Assets.GHOST,
  Assets.MAKER,
  Assets.TROLL,
  Assets.IMP,
  Assets.KEEPER,
  Assets.STATUE,
  Assets.PIRANHA,
  Assets.ITEMS,
  Assets.STATUS,
  Assets.HP_BAR,
  Assets.XP_BAR,
  // The menus: arches, banners, dashboard icons and hero portraits.
  Assets.ARCS_BG,
  Assets.ARCS_FG,
  Assets.BANNERS,
  Assets.DASHBOARD,
  Assets.AVATARS,
  Assets.SURFACE,
  Assets.PET,
  // The badge sheet and the padlock that stands in for one not yet earned.
  Assets.BADGES,
  Assets.LOCKED,
  // The title's torches.
  Assets.FIREBALL,
  // Ripples, bolts, wounds and rays all come off one sheet.
  Assets.EFFECTS,
  // The Halls, and the god at the bottom of them.
  Assets.TILES_HALLS,
  Assets.WATER_HALLS,
  Assets.EYE,
  Assets.SCORPIO,
  Assets.YOG,
  Assets.ROTTING,
  Assets.BURNING,
  Assets.LARVA,
  // What the whole descent is for.
  Assets.AMULET,
  // The City: its tiles, and the five things that live there.
  Assets.TILES_CITY,
  Assets.WATER_CITY,
  Assets.WARLOCK,
  Assets.GOLEM,
  Assets.SUCCUBUS,
  Assets.KING,
  Assets.UNDEAD,
  // The Caves: its tiles, and the four things that live there.
  Assets.TILES_CAVES,
  Assets.WATER_CAVES,
  Assets.SPINNER,
  Assets.ELEMENTAL,
  Assets.MONK,
  Assets.DM300,
  // The Prison: its tiles, and the four things that live there.
  Assets.TILES_PRISON,
  Assets.WATER_PRISON,
  Assets.SHAMAN,
  Assets.BAT,
  Assets.BRUTE,
  Assets.TENGU,
  Assets.ICONS,
  Assets.CHROME,
  Assets.BUFFS_SMALL,
  Assets.BUFFS_LARGE,
  Assets.TOOLBAR,
  Assets.SHADOW,
  Assets.SPECKS,
  Assets.SPELL_ICONS,
  ...GameScene.ASSETS,
]

/** Demo jumps show the whole layout under the fog, so the generated level is visible at once. */
let revealMap = true

/** Demo only: rebuilds the current run from `depth`, keeping the hero. */
function newLevel(depth: number): void {
  if (Dungeon.hero === null) {
    return
  }

  // As the stairs do (InterlevelScene.descend): bring every clock back to
  // zero first. Actor.clear restarts the world at zero but the hero keeps his
  // own time, so without this each jump left him further behind, and the
  // monsters took that many free turns before he could move.
  Actor.fixTime()

  // A demo jump starts the dungeon over from this floor: forget the floors
  // saved so far, so the stairs build fresh ones instead of loading old ones.
  Dungeon.deleteGame(Dungeon.hero.heroClass, true)
  Statistics.deepestFloor = depth - 1
  Dungeon.depth = depth - 1
  Dungeon.visible = new Array<boolean>(Level.LENGTH).fill(false)

  const level = Dungeon.newLevel()
  level.mapped.fill(revealMap)
  Dungeon.switchLevel(level, level.entrance)

  updateHint()
}

/**
 * The region a depth lies in, for the demo hint. Upstream has no such table;
 * the names are the ones its story windows use.
 */
function regionName(depth: number): string {
  if (depth <= 5) {
    return 'Sewers'
  } else if (depth <= 10) {
    return 'Prison'
  } else if (depth <= 15) {
    return 'Caves'
  } else if (depth <= 20) {
    return 'Dwarven Metropolis'
  } else {
    return 'Demon Halls'
  }
}

function updateHint(): void {
  const hint = document.getElementById('demo-hint')
  if (hint === null) {
    return
  }

  // The hints describe the dungeon's own controls, so they belong to GameScene
  // and nowhere else -- on the title, the hero picker or the rankings they are
  // both wrong and in the way.
  const inGame = Game.getScene() instanceof GameScene
  hint.style.display = inGame ? 'block' : 'none'
  if (!inGame || Dungeon.level === null) {
    return
  }
  const feeling = Dungeon.level.feeling === 'NONE' ? '' : ` · feeling: ${Dungeon.level.feeling.toLowerCase()}`
  hint.textContent =
    `${regionName(Dungeon.depth)}, depth ${Dungeon.depth}${feeling}\n` +
    `arrows/keypad step · space wait · Z rest · S search · I pack · X examine · 1/2 quickslots · E explore · D/U stairs · A strike · L messages\n` +
    `dev: Alt+R new level · Alt+1-4 depth · Alt+P potions · Alt+S scrolls · Alt+M ${revealMap ? 'hide' : 'reveal'} map · \` console`
}

function installHint(): void {
  const hint = document.createElement('div')
  hint.id = 'demo-hint'
  Object.assign(hint.style, {
    // Top centre, under the status pane: the bottom edge belongs to the game log
    // and, once ported, the toolbar.
    position: 'fixed',
    top: '64px',
    left: '50%',
    transform: 'translateX(-50%)',
    padding: '8px 10px',
    font: '12px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace',
    color: '#d8d2c4',
    background: 'rgba(0, 0, 0, 0.6)',
    whiteSpace: 'pre',
    pointerEvents: 'none',
    borderRadius: '4px',
  })
  document.body.append(hint)
}

/**
 * Dev-only shortcuts, all on Alt so they never shadow the game's own keys
 * (KeyBindings): Alt+R a new level, Alt+1-4 a depth, Alt+P one of each potion,
 * Alt+S one of each scroll, Alt+M the map revealed or not. Matched by
 * `e.code`, since Alt changes `e.key` on a Mac.
 */
function installControls(): void {
  window.addEventListener('keydown', (e) => {
    if (!e.altKey) {
      return
    }
    switch (e.code) {
      case 'KeyR':
        newLevel(Dungeon.depth)
        Game.switchScene(GameScene)
        break
      case 'Digit1':
      case 'Digit2':
      case 'Digit3':
      case 'Digit4':
        newLevel(Number(e.code.slice(-1)))
        Game.switchScene(GameScene)
        break
      case 'KeyP': {
        // Demo only: one of each potion, unidentified, for testing.
        const hero = Dungeon.hero
        if (hero !== null) {
          const kinds = [
            PotionOfHealing,
            PotionOfExperience,
            PotionOfToxicGas,
            PotionOfLiquidFlame,
            PotionOfStrength,
            PotionOfParalyticGas,
            PotionOfLevitation,
            PotionOfMindVision,
            PotionOfPurity,
            PotionOfInvisibility,
            PotionOfMight,
            PotionOfFrost,
          ]
          for (const Kind of kinds) {
            new Kind().collect(hero.belongings.backpack)
          }
          GLog.i('Demo: %d potions added to your pack', kinds.length)
        }
        break
      }
      case 'KeyS': {
        // Demo only: one of each scroll, unidentified, for testing.
        const hero = Dungeon.hero
        if (hero !== null) {
          const kinds = ScrollKinds.all()
          for (const Kind of kinds) {
            new Kind().collect(hero.belongings.backpack)
          }
          GLog.i('Demo: %d scrolls added to your pack', kinds.length)
        }
        break
      }
      case 'KeyM':
        revealMap = !revealMap
        Dungeon.level.mapped.fill(revealMap)
        Dungeon.observe()
        updateHint()
        break
      default:
        return
    }
    e.preventDefault()
  })
}

async function main(): Promise<void> {
  const canvas = document.getElementById('game')
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error('Missing #game canvas')
  }

  // Saves load from IndexedDB into memory while the textures load.
  await Promise.all([TextureCache.preload(PRELOAD), initFiles()])

  // Replays: every run recorded as it is played (Replay). ?replay starts the
  // page as the replay kept to watch, with its own mods, files and settings.
  installReplays()
  const replay = await replayToWatch()

  // Installed mods that are on, over the content, before anything is built
  // from it. One that no longer applies is skipped (and logged). ?nomods
  // starts without them, for when one keeps the game from starting.
  const withMods = replay === null && !new URLSearchParams(location.search).has('nomods')
  // ?mod=https://...: offered on the title screen, once (ModLink). The link
  // leaves the address now, so a reload does not offer it again.
  if (replay === null) {
    offerModLink()
  }
  // The translation chosen (Settings, Language) shows once its mod applies.
  Strings.setLanguage(Preferences.INSTANCE.getString(Preferences.KEY_LANGUAGE, ''))
  if (withMods) {
    await Mods.applyInstalled()
  }
  // Dev only: mods being written, from the dev server's mod folder, over
  // the installed ones and re-applied on each save (DevMods).
  if (import.meta.env.DEV && location.search.includes('devmods=')) {
    const { DevMods } = await import('./pixeldungeon/content/DevMods')
    for (const problem of await DevMods.start(DevMods.filesIn(location.search), withMods)) {
      console.error('Dev mod not applied:', problem)
    }
  }

  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)

  // ?seed=CODE: every new run in this page starts on that seed.
  if (replay === null) {
    const seedParam = new URLSearchParams(location.search).get('seed')
    Seed.custom = seedParam === null ? null : Seed.parse(seedParam)
  }

  new PixelDungeon(replay !== null ? InterlevelScene : TitleScene).start(canvas)
  if (replay !== null) {
    showReplayControls()
  }

  // A save sync file chosen before (Settings): picked up again (SaveSync).
  if (replay === null && SaveSync.supported()) {
    SaveSync.installPageHooks()
    void SaveSync.resume()
  }

  if (import.meta.env.DEV) {
    installHint()
    // The depth changes under the hint as the hero takes the stairs.
    window.setInterval(updateHint, 500)
    installControls()
    // Dev tools load apart, so the game the build ships carries none of them.
    const { installConsole, consolePrint } = await import('./dev/consoleOverlay')
    installConsole({
      newLevel: (depth) => {
        newLevel(depth)
        Game.switchScene(GameScene)
      },
    })
    import.meta.hot?.on('pd:mod-changed', async (data: { file: string }) => {
      const { DevMods } = await import('./pixeldungeon/content/DevMods')
      if (DevMods.has(data.file)) {
        void DevMods.reload().then((problems) => {
          const said = problems.length === 0 ? `reloaded ${data.file}` : problems.join('\n')
          consolePrint(said)
          if (problems.length === 0) {
            GLog.p('Dev: %s reloaded', data.file)
          } else {
            GLog.n('Dev: %s', problems[0]!)
            console.error(said)
          }
        })
      }
    })
  }

  installDevHandle()
}

/**
 * The replay `?replay` asks to watch, set up to play; null for none, or when
 * it cannot be (the title then says why). The kept copy goes, so starting
 * the page again leaves the replay.
 */
async function replayToWatch(): Promise<ReplayDoc | null> {
  if (!new URLSearchParams(location.search).has('replay') || !listFiles().includes(Replay.WATCH)) {
    return null
  }
  const json = readFile(Replay.WATCH)
  deleteFile(Replay.WATCH)
  await flushFiles()
  let problem: string | null
  let doc: ReplayDoc | null = null
  try {
    doc = Replay.parse(json)
    problem = await beginReplay(doc)
  } catch (e) {
    problem = e instanceof Error ? e.message : String(e)
  }
  if (problem !== null) {
    TitleScene.notice = problem
    return null
  }
  return doc
}

/** Takes a `?mod=` link out of the address and keeps it for the title screen. */
function offerModLink(): void {
  let link: URL | ModError | null
  try {
    link = ModLink.urlIn(location.href)
  } catch (e) {
    link = e instanceof ModError ? e : new ModError(String(e))
  }
  if (new URL(location.href).searchParams.has('mod')) {
    history.replaceState(history.state, '', ModLink.withoutLink(location.href))
  }
  ModLink.setPending(link)
}

/**
 * Dev-only handle on the running game, for poking at it from the console.
 *
 * Importing `/src/...` from the console instead would load a *second* copy of
 * the module graph — the dev server serves the page's modules under HMR-stamped
 * URLs — leaving you with a different Dungeon, a different Actor list and a
 * GameScene with no scene in it.
 *
 * `stepFrame` drives one frame by hand, which a hidden tab otherwise never gets
 * (browsers give background tabs no animation frames); the step is a duration in
 * milliseconds, because the frame length is what animations advance on.
 */
function installDevHandle(): void {
  if (!import.meta.env.DEV) {
    return
  }

  Object.assign(window, {
    PD: {
      Game,
      Actor,
      Dungeon,
      GamesInProgress,
      InterlevelScene,
      Level,
      GameScene,
      GLog,
      SaveSync,
      Replay,
      Player,
      Content,
      Daily,
      watchReplay,
      Lockstep,
      newLevel,
      stepFrame: (frames = 1, ms = 33): void => {
        // `step`/`stepFrame` are protected upstream too; this is scaffolding
        // reaching in, not a change to the port's shape.
        const loop = Game.instance as unknown as { step: number; stepFrame(): void; draw(): void }
        for (let i = 0; i < frames; i++) {
          loop.step = ms
          loop.stepFrame()
        }

        // stepFrame() updates but never draws, and a hidden tab never runs
        // onDrawFrame, so draw the last frame too — otherwise a screenshot shows
        // whatever was on the canvas before, layout and all.
        NoosaScript.get().resetCamera()
        gl.scissor(0, 0, Game.width, Game.height)
        gl.clear(gl.COLOR_BUFFER_BIT)
        loop.draw()
      },
    },
  })
}

registerServiceWorker()
main().catch(showStartupFailure)
