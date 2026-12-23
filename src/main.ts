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
import { Camera } from '@/watabou/noosa/Camera'
import { Game } from '@/watabou/noosa/Game'
import { NoosaScript } from '@/watabou/noosa/NoosaScript'
import { gl } from '@/watabou/gl/context'
import { GameMath } from '@/watabou/utils/misc'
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
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import { TitleScene } from '@/pixeldungeon/scenes/TitleScene'
import { GamesInProgress } from '@/pixeldungeon/GamesInProgress'

/**
 * Temporary entry point — vertical-slice milestone 4: a walkable level.
 *
 * Stands in for the scenes that are not ported yet: TitleScene and StartScene.
 * Like StartScene's start button, it picks the warrior and enters
 * InterlevelScene — continuing the saved run if there is one (the game saves
 * whenever the tab is hidden), otherwise starting a new one through
 * Dungeon.init. Everything after that is the real port.
 *
 * The keyboard shortcuts and wheel zoom below are demo scaffolding, not part of
 * the port. Tapping and dragging go through the ported CellSelector.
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
    `tap to walk · drag or two-finger scroll to pan · pinch or wheel to zoom\n` +
    `R new level · 1-4 depth · P potions · S scrolls · M ${revealMap ? 'hide' : 'reveal'} map`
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

/** Demo-only zoom and shortcuts. Tap and drag are handled by the ported CellSelector. */
function installControls(canvas: HTMLCanvasElement): void {
  let snapTimer = 0

  const zoomTo = (value: number): void => {
    const cam = Camera.main
    const next = GameMath.gate(PixelScene.minZoom, value, PixelScene.maxZoom)
    if (next !== cam.zoom) {
      cam.setZoom(next)
    }
  }

  /**
   * Pixel art only looks right at whole zoom levels, so a pinch settles onto one
   * once it stops — the same rounding CellSelector does when a pinch ends, and
   * it persists the choice the same way.
   */
  const snapZoomSoon = (): void => {
    window.clearTimeout(snapTimer)
    snapTimer = window.setTimeout(() => {
      zoomTo(Math.round(Camera.main.zoom))
      PixelDungeon.setZoom(Math.round(Camera.main.zoom - PixelScene.defaultZoom))
    }, 150)
  }

  /**
   * A mouse wheel reports coarse, discrete notches; a trackpad reports a stream
   * of small pixel deltas, often with some sideways drift. There is no flag that
   * says which device it is, so this is a heuristic — but only the zoom step
   * size rides on it, and a trackpad pinch is identified exactly (ctrlKey).
   */
  const isMouseWheel = (e: WheelEvent): boolean =>
    e.deltaMode !== WheelEvent.DOM_DELTA_PIXEL || (Math.abs(e.deltaY) >= 40 && Number.isInteger(e.deltaY))

  canvas.addEventListener(
    'wheel',
    (e) => {
      // Without this the browser zooms the whole page on a pinch.
      e.preventDefault()
      const cam = Camera.main

      if (e.ctrlKey) {
        // Trackpad pinch, which browsers report as ctrl + wheel. A gesture fires
        // dozens of small deltas, so the per-event factor has to stay gentle:
        // this doubles the zoom over roughly 140px of accumulated pinch.
        zoomTo(cam.zoom * Math.exp(-e.deltaY * 0.005))
        snapZoomSoon()
        return
      }

      if (isMouseWheel(e)) {
        zoomTo(cam.zoom + (e.deltaY < 0 ? 1 : -1))
        PixelDungeon.setZoom(Math.round(Camera.main.zoom - PixelScene.defaultZoom))
        return
      }

      // Two-finger scroll: pan, as dragging does.
      cam.target = null
      cam.scroll.offset((e.deltaX * Game.density) / cam.zoom, (e.deltaY * Game.density) / cam.zoom)
    },
    { passive: false },
  )

  window.addEventListener('keydown', (e) => {
    switch (e.key) {
      case 'r':
      case 'R':
        newLevel(Dungeon.depth)
        Game.switchScene(GameScene)
        break
      case '1':
      case '2':
      case '3':
      case '4':
        newLevel(Number(e.key))
        Game.switchScene(GameScene)
        break
      case 'p':
      case 'P': {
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
      case 's':
      case 'S': {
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
      case 'm':
      case 'M':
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

  await TextureCache.preload(PRELOAD)

  PathFinder.setMapSize(Level.WIDTH, Level.HEIGHT)

  installHint()
  // The depth changes under the hint as the hero takes the stairs.
  window.setInterval(updateHint, 500)

  new PixelDungeon(TitleScene).start(canvas)
  installControls(canvas)

  installDevHandle()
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

void main()
