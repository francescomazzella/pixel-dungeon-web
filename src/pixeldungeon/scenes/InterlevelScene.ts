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

import { FileNotFoundError } from '@/java/files'
import { MissingModsError } from '@/pixeldungeon/content/Mods'
import type { BitmapText } from '@/watabou/noosa/BitmapText'
import { Camera } from '@/watabou/noosa/Camera'
import { Game } from '@/watabou/noosa/Game'
import { Music } from '@/watabou/noosa/audio/Music'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { Actor } from '@/pixeldungeon/actors/Actor'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import { Generator } from '@/pixeldungeon/items/Generator'
import { bindLate } from '@/pixeldungeon/late'
import { Statistics } from '@/pixeldungeon/Statistics'
import { Level } from '@/pixeldungeon/levels/Level'
import type { HeroClass } from '@/pixeldungeon/actors/hero/HeroClass'
import { GameLog } from '@/pixeldungeon/ui/GameLog'
import { StartScene } from './StartScene'
import { WndError } from '@/pixeldungeon/windows/WndError'
import { ID_SEWERS } from '@/pixeldungeon/windows/WndStory'
import { GameScene } from './GameScene'
import { PixelScene } from './PixelScene'
import { text } from '@/pixeldungeon/content/Strings'

/** Upstream `InterlevelScene.Mode`. */
export type InterlevelMode = 'DESCEND' | 'ASCEND' | 'CONTINUE' | 'RESURRECT' | 'RETURN' | 'FALL' | 'NONE'

type Phase = 'FADE_IN' | 'STATIC' | 'FADE_OUT'

/**
 * The black screen between two floors, which saves the one the hero leaves and
 * builds or loads the one he arrives at.
 *
 * Upstream does that work on a background thread while the message fades in.
 * There are no threads here; it runs on the scene's first update instead, and
 * the phases carry on exactly as they would once the thread had finished.
 */
export class InterlevelScene extends PixelScene {
  private static readonly TIME_TO_FADE = 0.3

  private static get TXT_DESCENDING(): string {
    return text('scenes.InterlevelScene.TXT_DESCENDING')
  }

  private static get TXT_ASCENDING(): string {
    return text('scenes.InterlevelScene.TXT_ASCENDING')
  }

  private static get TXT_LOADING(): string {
    return text('scenes.InterlevelScene.TXT_LOADING')
  }

  private static get TXT_RESURRECTING(): string {
    return text('scenes.InterlevelScene.TXT_RESURRECTING')
  }

  private static get TXT_RETURNING(): string {
    return text('scenes.InterlevelScene.TXT_RETURNING')
  }

  private static get TXT_FALLING(): string {
    return text('scenes.InterlevelScene.TXT_FALLING')
  }

  private static readonly ERR_FILE_NOT_FOUND = 'File not found. For some reason.'
  private static readonly ERR_GENERIC = 'Something went wrong...'

  public static mode: InterlevelMode = 'NONE'

  public static returnDepth = 0
  public static returnPos = 0

  public static noStory = false

  public static fallIntoPit = false

  private phase: Phase = 'FADE_IN'
  private timeLeft = 0

  private message: BitmapText = null as unknown as BitmapText

  /** Upstream's `thread.isAlive()`, inverted. */
  private done = false
  private error: string | null = null

  /** Told as the scene starts, before anything is loaded (Replay; PORTING.md, "Replays"). */
  public static onCreate: ((mode: InterlevelMode, newRun: boolean) => void) | null = null

  public override create(): void {
    super.create()
    InterlevelScene.onCreate?.(InterlevelScene.mode, Dungeon.hero === null)

    let text = ''
    switch (InterlevelScene.mode) {
      case 'DESCEND':
        text = InterlevelScene.TXT_DESCENDING
        break
      case 'ASCEND':
        text = InterlevelScene.TXT_ASCENDING
        break
      case 'CONTINUE':
        text = InterlevelScene.TXT_LOADING
        break
      case 'RESURRECT':
        text = InterlevelScene.TXT_RESURRECTING
        break
      case 'RETURN':
        text = InterlevelScene.TXT_RETURNING
        break
      case 'FALL':
        text = InterlevelScene.TXT_FALLING
        break
      default:
    }

    this.message = PixelScene.createText(text, 9)
    this.message.measure()
    this.message.x = (Camera.main.width - this.message.getWidth()) / 2
    this.message.y = (Camera.main.height - this.message.getHeight()) / 2
    this.add(this.message)

    this.phase = 'FADE_IN'
    this.timeLeft = InterlevelScene.TIME_TO_FADE
  }

  /** Upstream's thread body. */
  private run(): void {
    try {
      Generator.reset()

      switch (InterlevelScene.mode) {
        case 'DESCEND':
          this.descend()
          break
        case 'ASCEND':
          this.ascend()
          break
        case 'CONTINUE':
          this.restore()
          break
        case 'RESURRECT':
          this.resurrect()
          break
        case 'RETURN':
          this.returnTo()
          break
        case 'FALL':
          this.fall()
          break
        default:
      }

      // Upstream: `depth % 5 == 0`. Web: the content says which floors are bosses'.
      if (Dungeon.bossLevel()) {
        Sample.INSTANCE.load(Assets.SND_BOSS)
      }
    } catch (e) {
      console.error(e)
      this.error =
        e instanceof FileNotFoundError
          ? InterlevelScene.ERR_FILE_NOT_FOUND
          : e instanceof MissingModsError
            ? e.message
            : InterlevelScene.ERR_GENERIC
    }

    this.done = true

    if (this.phase === 'STATIC' && this.error === null) {
      this.phase = 'FADE_OUT'
      this.timeLeft = InterlevelScene.TIME_TO_FADE
    }
  }

  public override update(): void {
    super.update()

    if (!this.done) {
      this.run()
    }

    const p = this.timeLeft / InterlevelScene.TIME_TO_FADE

    switch (this.phase) {
      case 'FADE_IN':
        this.message.setAlpha(1 - p)
        if ((this.timeLeft -= Game.elapsed) <= 0) {
          if (this.done && this.error === null) {
            this.phase = 'FADE_OUT'
            this.timeLeft = InterlevelScene.TIME_TO_FADE
          } else {
            this.phase = 'STATIC'
          }
        }
        break

      case 'FADE_OUT':
        this.message.setAlpha(p)

        if (
          InterlevelScene.mode === 'CONTINUE' ||
          (InterlevelScene.mode === 'DESCEND' && Dungeon.depth === 1)
        ) {
          Music.INSTANCE.volume(p)
        }
        if ((this.timeLeft -= Game.elapsed) <= 0) {
          Game.switchScene(GameScene)
        }
        break

      case 'STATIC':
        if (this.error !== null) {
          this.add(
            new (class extends WndError {
              public override onBackPressed(): void {
                super.onBackPressed()
                InterlevelScene.backToSafety()
              }
            })(this.error),
          )
          this.error = null
        }
        break
    }
  }

  /** After the error window: back to the hero picker, as upstream. */
  private static backToSafety(): void {
    Game.switchScene(StartScene)
  }

  private descend(): void {
    Actor.fixTime()

    if (Dungeon.hero === null) {
      Dungeon.init()
      if (InterlevelScene.noStory) {
        Dungeon.chapters.add(ID_SEWERS)
        InterlevelScene.noStory = false
      }
      GameLog.wipe()
    } else {
      Dungeon.saveLevel()
    }

    let level: Level
    if (Dungeon.depth >= Statistics.deepestFloor) {
      level = Dungeon.newLevel()
    } else {
      Dungeon.depth++
      level = Dungeon.loadLevel((Dungeon.hero as Hero).heroClass)
    }
    Dungeon.switchLevel(level, level.entrance)
  }

  private restore(): void {
    Actor.fixTime()

    GameLog.wipe()

    const cl = StartScene.curClass as HeroClass
    Dungeon.loadGame(cl)
    if (Dungeon.depth === -1) {
      Dungeon.depth = Statistics.deepestFloor
      Dungeon.switchLevel(Dungeon.loadLevel(cl), -1)
    } else {
      const level = Dungeon.loadLevel(cl)
      const hero = Dungeon.hero as Hero
      Dungeon.switchLevel(level, Level.resizingNeeded ? level.adjustPos(hero.pos) : hero.pos)
    }
  }

  /**
   * Back from an ankh.
   *
   * On a boss floor the level is thrown away and rebuilt one depth up -- the
   * boss is not fought again on a corpse's terms. Anywhere else the same floor
   * is regenerated and the hero walks back in at the entrance.
   */
  private resurrect(): void {
    Actor.fixTime()

    const hero = Dungeon.hero as Hero
    if (Dungeon.bossLevel()) {
      hero.resurrect(Dungeon.depth)
      Dungeon.depth--
      const level = Dungeon.newLevel()
      Dungeon.switchLevel(level, level.entrance)
    } else {
      hero.resurrect(-1)
      Dungeon.resetLevel()
    }
  }

  private fall(): void {
    Actor.fixTime()
    Dungeon.saveLevel()

    let level: Level
    if (Dungeon.depth >= Statistics.deepestFloor) {
      level = Dungeon.newLevel()
    } else {
      Dungeon.depth++
      level = Dungeon.loadLevel((Dungeon.hero as Hero).heroClass)
    }
    Dungeon.switchLevel(level, InterlevelScene.fallIntoPit ? level.pitCell() : level.randomRespawnCell())
  }

  /** By Lloyd's beacon, to the floor and cell where it was set. */
  private returnTo(): void {
    Actor.fixTime()

    Dungeon.saveLevel()
    Dungeon.depth = InterlevelScene.returnDepth
    const level = Dungeon.loadLevel((Dungeon.hero as Hero).heroClass)
    Dungeon.switchLevel(
      level,
      Level.resizingNeeded ? level.adjustPos(InterlevelScene.returnPos) : InterlevelScene.returnPos,
    )
  }

  private ascend(): void {
    Actor.fixTime()

    Dungeon.saveLevel()
    Dungeon.depth--
    const level = Dungeon.loadLevel((Dungeon.hero as Hero).heroClass)
    Dungeon.switchLevel(level, level.exit)
  }

  protected override onBackPressed(): void {
    // Do nothing
  }
}

// Chasm reaches this through `late`; see late.ts.
bindLate('InterlevelScene', InterlevelScene)
