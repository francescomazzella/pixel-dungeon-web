/*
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

import { Gamepads } from '../input/Gamepads'
import type { NoArgType } from '@/java/lang'
import { Script } from '@/watabou/glscripts/Script'
import { initGL, gl } from '@/watabou/gl/context'
import { Quad } from '@/watabou/gl/Quad'
import { VertexBuffer } from '@/watabou/gl/Attribute'
import { Keys } from '@/watabou/input/Keys'
import { Wheel } from '@/watabou/input/Wheel'
import { Lockstep, type InputEvent } from '@/watabou/input/Lockstep'
import { Touchscreen } from '@/watabou/input/Touchscreen'
import { Music } from './audio/Music'
import { Sample } from './audio/Sample'
import { SystemTime } from '@/watabou/utils/misc'
import { Camera } from './Camera'
import { NoosaScript } from './NoosaScript'
import type { Scene } from './Scene'

/**
 * The game loop. Upstream this is an Android `Activity` driving a
 * `GLSurfaceView`; here it owns a canvas and a `requestAnimationFrame` loop.
 *
 * The Android lifecycle maps onto page lifecycle: `onPause`/`onResume` become
 * `visibilitychange`, and `onSurfaceChanged` becomes a `ResizeObserver`.
 */
export class Game {
  public static instance: Game = null as unknown as Game

  // Actual size of the screen
  public static width = 0
  public static height = 0

  // Density: mdpi=1, hdpi=1.5, xhdpi=2...
  public static density = 1

  /**
   * Upstream reads this from the Android manifest's `versionName` at runtime;
   * there is no manifest here, so it is the ported release's, written out.
   */
  public static version = '1.9.1'

  // Current scene
  protected scene: Scene | null = null
  // New scene we are going to switch to
  protected requestedScene: Scene | null = null
  // true if scene switch is requested
  protected requestedReset = true
  // New scene class
  protected sceneClass: NoArgType<Scene>

  // Current time in milliseconds
  protected now = 0
  // Milliseconds passed since previous update
  protected step = 0

  public static timeScale = 1
  public static elapsed = 0

  protected canvas: HTMLCanvasElement = null as unknown as HTMLCanvasElement

  private running = false
  private frameHandle = 0

  private sized = false

  constructor(c: NoArgType<Scene>) {
    this.sceneClass = c
  }

  /** Upstream `onCreate`. */
  public start(canvas: HTMLCanvasElement): void {
    Game.instance = this
    this.canvas = canvas

    Game.density = window.devicePixelRatio || 1

    initGL(canvas)
    this.onSurfaceCreated()

    this.resize()
    new ResizeObserver(() => this.resize()).observe(canvas)

    this.listen()

    this.running = true
    this.frameHandle = requestAnimationFrame(this.onDrawFrame)
  }

  /**
   * Canvas-relative position in framebuffer pixels.
   *
   * Pointer coordinates arrive in CSS pixels relative to the viewport, but the
   * game reasons in the framebuffer's coordinate space (`Game.width`/`height`),
   * which is `density` times larger.
   */
  private pointerPos(e: PointerEvent): [number, number] {
    const rect = this.canvas.getBoundingClientRect()
    return [
      ((e.clientX - rect.left) / rect.width) * Game.width,
      ((e.clientY - rect.top) / rect.height) * Game.height,
    ]
  }

  /** Pointers pressed on the canvas: only their moves are the game's. */
  private readonly pressed = new Set<number>()

  /**
   * Web addition (PORTING.md, "Replays"): input reaches the game at the start
   * of a frame (Lockstep), as Android's does, rather than as the page gets it.
   */
  private applyInput(e: InputEvent): void {
    switch (e[0]) {
      case 'd':
        Touchscreen.pointerDown(e[1], e[2], e[3])
        break
      case 'm':
        Touchscreen.pointerMove(e[1], e[2], e[3])
        break
      case 'u':
        Touchscreen.pointerUp(e[1])
        break
      case 'x':
        Touchscreen.reset()
        Keys.releaseAll()
        break
      case 'k':
        Keys.processKeyEvent(e[1], e[2] === 1)
        break
      case 'w':
        Wheel.event.dispatch({
          x: e[1],
          y: e[2],
          deltaX: e[3],
          deltaY: e[4],
          pinch: e[5] === 1,
          notched: e[6] === 1,
        })
        break
      case 's':
        this.applySize(e[1], e[2], e[3])
        if (Game.fixedSize !== null) {
          Game.fixedSize = [e[1], e[2], e[3]]
          this.resize()
        }
        break
      case 'p':
        break
    }
  }

  private listen(): void {
    this.canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault()
      this.canvas.setPointerCapture(e.pointerId)
      this.pressed.add(e.pointerId)
      const [x, y] = this.pointerPos(e)
      Lockstep.push(['d', e.pointerId, x, y])
    })
    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.pressed.has(e.pointerId)) {
        return
      }
      e.preventDefault()
      const [x, y] = this.pointerPos(e)
      Lockstep.push(['m', e.pointerId, x, y])
    })
    const release = (e: PointerEvent): void => {
      if (!this.pressed.delete(e.pointerId)) {
        return
      }
      e.preventDefault()
      Lockstep.push(['u', e.pointerId])
    }
    this.canvas.addEventListener('pointerup', release)
    this.canvas.addEventListener('pointercancel', release)

    // Right-click would otherwise open the context menu mid-gesture.
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault())

    // A key held with Ctrl, Cmd or Alt is the browser's (or the demo's), not
    // the game's. A held key repeats, so holding an arrow walks.
    window.addEventListener('keydown', (e) => {
      const code = Keys.fromEvent(e)
      if (code !== null) {
        e.preventDefault()
        Lockstep.push(['k', code, 1])
      }
    })
    window.addEventListener('keyup', (e) => {
      const code = Keys.fromEvent(e)
      if (code !== null) {
        e.preventDefault()
        Lockstep.push(['k', code, 0])
      }
    })

    // Web addition: the wheel, and a trackpad pinch, which browsers report as
    // a ctrl + wheel event. Without preventDefault the page itself would zoom.
    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault()
        const rect = this.canvas.getBoundingClientRect()
        Lockstep.push([
          'w',
          ((e.clientX - rect.left) / rect.width) * Game.width,
          ((e.clientY - rect.top) / rect.height) * Game.height,
          e.deltaX * Game.density,
          e.deltaY * Game.density,
          e.ctrlKey ? 1 : 0,
          Wheel.isNotched(e.deltaMode, e.deltaY) ? 1 : 0,
        ])
      },
      { passive: false },
    )

    // Hidden, or leaving: pagehide also covers a navigation that skips the
    // visibility change, and a page put into the back-forward cache. Pausing
    // twice would save twice, so each is guarded.
    let paused = false
    const pause = (): void => {
      if (!paused) {
        paused = true
        this.pressed.clear()
        Lockstep.push(['x'])
        // Saved now, while the page still can: a replay does it at this frame.
        if (!Lockstep.replaying) {
          Lockstep.mark(['p'])
          this.onPause()
        }
      }
    }
    const resume = (): void => {
      if (paused) {
        paused = false
        this.onResume()
      }
    }
    document.addEventListener('visibilitychange', () => (document.hidden ? pause() : resume()))
    window.addEventListener('pagehide', pause)
    window.addEventListener('pageshow', (e) => {
      if (e.persisted) {
        resume()
      }
    })

    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      this.running = false
    })
    this.canvas.addEventListener('webglcontextrestored', () => {
      Script.reset()
      Quad.reset()
      VertexBuffer.reset()
      this.onSurfaceCreated()
      this.running = true
      this.frameHandle = requestAnimationFrame(this.onDrawFrame)
    })
  }

  /**
   * Upstream `onSurfaceChanged`.
   *
   * Android only resizes on rotation, so upstream just records the new size.
   * A browser window can change at any moment — and `devicePixelRatio` changes
   * with it on zoom or a move between displays — so this also refreshes the
   * camera projection and rebuilds the scene, since scenes lay themselves out
   * once in `create()`. The rebuild is debounced so dragging a window edge does
   * not thrash it.
   */
  /**
   * Web addition (PORTING.md, "Replays"): the size a replay was recorded at,
   * width, height and density. The canvas keeps it, letterboxed in the
   * window; the page's own sizes are not the game's while it is set.
   */
  public static fixedSize: [number, number, number] | null = null

  private resize(): void {
    if (Game.fixedSize !== null) {
      const [w, h, d] = Game.fixedSize
      const scale = Math.min(window.innerWidth / (w / d), window.innerHeight / (h / d))
      this.canvas.style.width = `${(w / d) * scale}px`
      this.canvas.style.height = `${(h / d) * scale}px`
      this.canvas.style.margin = 'auto'
      if (!this.sized) {
        this.applySize(w, h, d)
        this.sized = true
      }
      return
    }
    const density = window.devicePixelRatio || 1
    const width = Math.max(1, Math.round(this.canvas.clientWidth * density))
    const height = Math.max(1, Math.round(this.canvas.clientHeight * density))

    if (!this.sized) {
      this.applySize(width, height, density)
      this.sized = true
      return
    }
    // Later sizes are input: they reach the game at a frame (Lockstep).
    Lockstep.push(['s', width, height, density])
  }

  /**
   * A new size, and the scene rebuilt for it a moment later: six frames (a
   * tenth of a second), so dragging a window edge does not thrash it.
   */
  public applySize(width: number, height: number, density: number): void {
    Game.density = density
    if (this.canvas.width === width && this.canvas.height === height) {
      return
    }

    this.canvas.width = width
    this.canvas.height = height

    gl.viewport(0, 0, width, height)

    Game.width = width
    Game.height = height

    Camera.updateProjection()

    if (this.sized) {
      this.resetAtFrame = Lockstep.frame + 6
    }
  }

  /** The frame the scene is rebuilt at, after a change of size; -1 for none. */
  private resetAtFrame = -1

  /** Time not yet stepped, in ms (Lockstep: frames are of one length). */
  private lag = 0

  /** Upstream `onSurfaceCreated`. */
  private onSurfaceCreated(): void {
    gl.enable(gl.BLEND)
    // For premultiplied alpha:
    // gl.blendFunc( gl.ONE, gl.ONE_MINUS_SRC_ALPHA )
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)

    gl.enable(gl.SCISSOR_TEST)
  }

  public onResume(): void {
    this.now = 0
    if (this.scene !== null) {
      this.scene.resume()
    }

    Music.INSTANCE.resume()
    Sample.INSTANCE.resume()
  }

  public onPause(): void {
    if (this.scene !== null) {
      this.scene.pause()
    }

    Music.INSTANCE.pause()
    Sample.INSTANCE.pause()
  }

  /** Upstream `onDestroy`. */
  public destroyGame(): void {
    this.running = false
    cancelAnimationFrame(this.frameHandle)

    if (this.scene !== null) {
      this.scene.destroy()
      this.scene = null
    }

    Game.instance = null as unknown as Game

    Music.INSTANCE.mute()
    Sample.INSTANCE.reset()
  }

  /** Upstream `Activity.finish()`, which quits the app. A web page cannot. */
  public finish(): void {}

  /**
   * Web addition (PORTING.md, "Divergences"): the page in fullscreen, through
   * the browser's Fullscreen API -- what Android's immersive mode was for. A
   * browser allows it only in answer to a click or a key, which the caller's
   * tap is; the canvas's ResizeObserver handles the change of size.
   */
  public static setFullscreen(value: boolean): void {
    if (typeof document === 'undefined') {
      return
    }
    if (value && document.fullscreenElement === null) {
      void document.documentElement.requestFullscreen?.().catch(() => {})
    } else if (!value && document.fullscreenElement !== null) {
      void document.exitFullscreen?.().catch(() => {})
    }
  }

  public static isFullscreen(): boolean {
    return (
      typeof document !== 'undefined' &&
      document.fullscreenElement !== null &&
      document.fullscreenElement !== undefined
    )
  }

  private readonly onDrawFrame = (): void => {
    if (!this.running) {
      return
    }
    this.frameHandle = requestAnimationFrame(this.onDrawFrame)

    if (Game.width === 0 || Game.height === 0) {
      return
    }

    SystemTime.tick()
    const rightNow = SystemTime.now
    const took = this.now === 0 ? 0 : rightNow - this.now
    this.now = rightNow

    // Web addition (PORTING.md, "Replays"): frames of one length, as many as
    // the time that passed holds (a few at most, after a stall). Upstream
    // steps once a frame by however long it took.
    const most = Lockstep.MAX_CATCH_UP * Lockstep.speed
    this.lag = Math.min(this.lag + took * Lockstep.speed, Lockstep.STEP_MS * most)
    for (let n = 0; this.lag >= Lockstep.STEP_MS && n < most; n++) {
      this.lag -= Lockstep.STEP_MS
      this.step = Lockstep.STEP_MS
      this.stepFrame()
    }

    NoosaScript.get().resetCamera()
    gl.scissor(0, 0, Game.width, Game.height)
    gl.clear(gl.COLOR_BUFFER_BIT)
    this.draw()
  }

  public static resetScene(): void {
    Game.switchScene(Game.instance.sceneClass)
  }

  public static switchScene(c: NoArgType<Scene>): void {
    Game.instance.sceneClass = c
    Game.instance.requestedReset = true
  }

  public static getScene(): Scene | null {
    // `instance` is declared non-null but is only set once the game boots, and
    // every caller already treats this as nullable. Upstream never sees the
    // gap because Android always has an Activity; a headless run does.
    return Game.instance?.scene ?? null
  }

  /** Upstream `step()`; renamed to avoid colliding with the `step` field. */
  protected stepFrame(): void {
    const events = Lockstep.eventsNow()
    // A replay saves where the recording's page was hidden, before the frame.
    if (events.some((e) => e[0] === 'p')) {
      this.scene?.pause()
    }
    if (this.resetAtFrame === Lockstep.frame) {
      this.resetAtFrame = -1
      this.requestedReset = true
    }

    if (this.requestedReset) {
      this.requestedReset = false
      this.requestedScene = new this.sceneClass()
      this.switchScene()
    }

    // Web addition: gamepads, read once a frame (they have no events to listen to).
    if (!Lockstep.replaying) {
      Gamepads.poll(Game.elapsed)
    }
    // The frame's input, once its scene is in place: upstream processes its
    // touches and keys in update(), after any switch (Lockstep).
    for (const e of events) {
      if (e[0] !== 'p') {
        Lockstep.apply(e, (ev) => this.applyInput(ev))
      }
    }

    this.update()
    Lockstep.frame++
  }

  protected draw(): void {
    this.scene?.draw()
  }

  protected switchScene(): void {
    Camera.reset()

    if (this.scene !== null) {
      this.scene.destroy()
    }
    this.scene = this.requestedScene
    this.scene?.create()

    Game.elapsed = 0
    Game.timeScale = 1
  }

  protected update(): void {
    Game.elapsed = Game.timeScale * this.step * 0.001

    this.scene?.update()
    Camera.updateAll()
  }

  /** Upstream uses the device vibrator; the web equivalent needs no permission. */
  public static vibrate(milliseconds: number): void {
    navigator.vibrate?.(milliseconds)
  }
}
