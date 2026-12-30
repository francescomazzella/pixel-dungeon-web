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
import { VisualRandom } from '@/watabou/utils/VisualRandom'
import { Accessibility } from '@/pixeldungeon/ui/Accessibility'
import { Splash } from '@/pixeldungeon/effects/Splash'
import { Alert, EmoIcon, Sleep } from '@/pixeldungeon/effects/EmoIcon'
import { IceBlock } from '@/pixeldungeon/effects/IceBlock'
import { TorchHalo } from '@/pixeldungeon/effects/TorchHalo'
import { idiv } from '@/java/lang'
import { skipped } from '@/java/notPorted'
import { Utils } from '@/pixeldungeon/utils/Utils'
import type { Emitter } from '@/watabou/noosa/particles/Emitter'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Game } from '@/watabou/noosa/Game'
import { Animation, MovieClip, type AnimationListener } from '@/watabou/noosa/MovieClip'
import { AlphaTweener } from '@/watabou/noosa/tweeners/AlphaTweener'
import { PosTweener } from '@/watabou/noosa/tweeners/PosTweener'
import { Tweener, type TweenerListener } from '@/watabou/noosa/tweeners/Tweener'
import type { Visual } from '@/watabou/noosa/Visual'
import type { Callback } from '@/watabou/utils/misc'
import { PointF } from '@/watabou/utils/PointF'
import type { Char } from '@/pixeldungeon/actors/Char'
import { Assets } from '@/pixeldungeon/Assets'
import { Content } from '@/pixeldungeon/content/Content'
import { TextureFilm } from '@/watabou/noosa/TextureFilm'
import { Speck } from '@/pixeldungeon/effects/Speck'
import { FlameParticle } from '@/pixeldungeon/effects/particles/FlameParticle'
import { late } from '@/pixeldungeon/late'
import { registerClass } from '@/java/registry'

/** Upstream `CharSprite.State`. */
export type CharSpriteState = 'BURNING' | 'LEVITATING' | 'INVISIBLE' | 'PARALYSED' | 'FROZEN' | 'ILLUMINATED'

/**
 * A creature on the map: its animations, its movement between cells, and the
 * visual states buffs put it in.
 *
 * This is a sprite base class, so it imports nothing from the game logic or
 * scenes: `Level`, `DungeonTilemap` and GameScene are reached through
 * `late` at call time. See `@/pixeldungeon/late`.
 */
export class CharSprite extends MovieClip implements TweenerListener, AnimationListener {
  public static readonly DEFAULT = 0xffffff
  // Getters, not constants: the palette can change (Accessibility). Web addition.
  public static get POSITIVE(): number {
    return Accessibility.palette().positive
  }
  public static get NEGATIVE(): number {
    return Accessibility.palette().negative
  }
  public static get WARNING(): number {
    return Accessibility.palette().warning
  }
  public static get NEUTRAL(): number {
    return Accessibility.palette().neutral
  }

  private static readonly MOVE_INTERVAL = 0.1
  private static readonly FLASH_INTERVAL = 0.05

  protected idleAnim: Animation | null = null
  protected runAnim: Animation | null = null
  protected attackAnim: Animation | null = null
  protected operateAnim: Animation | null = null
  protected zapAnim: Animation | null = null
  protected dieAnim: Animation | null = null

  protected animCallback: Callback | null = null

  protected motion: Tweener | null = null

  protected burning: Emitter | null = null
  protected levitation: Emitter | null = null

  private jumpTweener: Tweener | null = null
  private jumpCallback: Callback | null = null

  private flashTime = 0

  protected sleeping = false

  public ch: Char | null = null

  public isMoving = false

  constructor() {
    super()
    this.listener = this
  }

  /**
   * Takes the texture and animations from the content (content/sprites.ts):
   * the frames are data, what the sprite does with them code. Web addition.
   */
  /** An animation useLook set, by field: for code that builds on one (a clone). */
  protected anim(field: string): Animation {
    const a = (this as unknown as Record<string, unknown>)[field]
    if (!(a instanceof Animation)) {
      throw new Error(`${this.constructor.name} has no animation "${field}" in its content`)
    }
    return a
  }

  protected useLook(id: string): void {
    const def = Content.sprite(id)
    this.setTexture(def.texture)
    const film = TextureFilm.grid(this.texture, def.frame[0], def.frame[1])
    const self = this as unknown as Record<string, Animation>
    for (const [field, a] of Object.entries(def.anims)) {
      self[field] = new Animation(a.fps, a.loop === true).framesFrom(film, ...a.frames)
    }
  }

  public link(ch: Char): void {
    this.ch = ch
    ch.sprite = this

    this.place(ch.pos)
    this.turnTo(ch.pos, VisualRandom.Int(late.Level.LENGTH))

    ch.updateSpriteState()
  }

  /** Where the sprite's top-left goes so it stands centred at the bottom of `cell`. */
  public worldToCamera(cell: number): PointF {
    const csize = late.DungeonTilemap.SIZE

    return new PointF(
      ((cell % late.Level.WIDTH) + 0.5) * csize - this.width * 0.5,
      (idiv(cell, late.Level.WIDTH) + 1.0) * csize - this.height,
    )
  }

  public place(cell: number): void {
    this.setPoint(this.worldToCamera(cell))
  }

  public showStatus(color: number, text: string, ...args: unknown[]): void {
    if (!this.visible) {
      return
    }

    const line = args.length > 0 ? Utils.format(text, ...args) : text

    // FloatingText comes through `late`: it is built on GameScene, which this
    // sprite sits well below.
    const FloatingText = late.FloatingText
    const x = this.x + this.width * 0.5

    if (this.ch !== null) {
      // Keyed on the character, so several numbers at once stack rather than
      // landing on top of one another.
      FloatingText.showKeyed(x, this.y, this.ch.pos, line, color)
    } else {
      FloatingText.show(x, this.y, line, color)
    }
  }

  public idle(): void {
    this.play(this.idleAnim)
  }

  public move(from: number, to: number): void {
    this.play(this.runAnim)

    const motion = new PosTweener(this, this.worldToCamera(to), CharSprite.MOVE_INTERVAL)
    motion.listener = this
    this.motion = motion
    this.parent?.add(motion)

    this.isMoving = true

    this.turnTo(from, to)

    if (this.visible && late.Level.water[from] && this.ch !== null && !this.ch.flying) {
      late.GameScene.ripple(from)
    }

    this.ch?.onMotionComplete()
  }

  public interruptMotion(): void {
    if (this.motion !== null) {
      this.onComplete(this.motion)
    }
  }

  /** Upstream `attack( int cell )` and `attack( int cell, Callback )`. */
  public attack(cell: number, callback: Callback | null = null): void {
    if (callback !== null) {
      this.animCallback = callback
    }
    if (this.ch !== null) {
      this.turnTo(this.ch.pos, cell)
    }
    this.play(this.attackAnim)
  }

  public operate(cell: number): void {
    if (this.ch !== null) {
      this.turnTo(this.ch.pos, cell)
    }
    this.play(this.operateAnim)
  }

  public zap(cell: number): void {
    if (this.ch !== null) {
      this.turnTo(this.ch.pos, cell)
    }
    this.play(this.zapAnim)
  }

  public turnTo(from: number, to: number): void {
    const fx = from % late.Level.WIDTH
    const tx = to % late.Level.WIDTH
    if (tx > fx) {
      this.flipHorizontal = false
    } else if (tx < fx) {
      this.flipHorizontal = true
    }
  }

  public jump(from: number, to: number, callback: Callback): void {
    this.jumpCallback = callback

    const distance = late.Level.distance(from, to)
    const jump = new JumpTweener(this, this.worldToCamera(to), distance * 4, distance * 0.1)
    jump.listener = this
    this.jumpTweener = jump
    this.parent?.add(jump)

    this.turnTo(from, to)
  }

  public die(): void {
    this.sleeping = false
    this.play(this.dieAnim)

    this.emo?.killAndErase()
  }

  public emitter(): Emitter | null {
    const emitter = late.GameScene.emitter()
    emitter?.posTarget(this)
    return emitter
  }

  public centerEmitter(): Emitter | null {
    const emitter = late.GameScene.emitter()
    emitter?.posPoint(this.center())
    return emitter
  }

  public bottomEmitter(): Emitter | null {
    const emitter = late.GameScene.emitter()
    emitter?.pos(this.x, this.y + this.height, this.width, 0)
    return emitter
  }

  public burst(color: number, n: number): void {
    if (this.visible) {
      Splash.at(this.center(), color, n)
    }
  }

  public bloodBurstA(from: PointF, damage: number): void {
    if (this.visible && this.ch !== null) {
      const c = this.center()
      // More blood for a deeper wound, capped at nine droplets.
      const n = Math.min(Math.trunc(9 * Math.sqrt(damage / this.ch.HT)), 9)
      Splash.atCone(c, PointF.angle(from, c), Math.PI / 2, this.blood(), n)
    }
  }

  public blood(): number {
    return 0xffbb0000
  }

  public flash(): void {
    this.ra = this.ba = this.ga = 1
    this.flashTime = CharSprite.FLASH_INTERVAL
  }

  /** Upstream's PotionOfInvisibility.ALPHA. */
  private static readonly INVISIBLE_ALPHA = 0.4

  public add(state: CharSpriteState): void {
    switch (state) {
      case 'BURNING':
        this.burning = this.emitter()
        this.burning?.pour(FlameParticle.FACTORY, 0.06)
        if (this.visible) {
          Sample.INSTANCE.play(Assets.SND_BURNING)
        }
        break
      case 'LEVITATING':
        this.levitation = this.emitter()
        this.levitation?.pour(Speck.factory(Speck.JET), 0.02)
        break
      case 'INVISIBLE':
        // Upstream calls PotionOfInvisibility.melt; a sprite base class cannot
        // import an item, so the same fade lives here.
        if (this.parent !== null) {
          this.parent.add(new AlphaTweener(this, CharSprite.INVISIBLE_ALPHA, 0.4))
        } else {
          this.setAlpha(CharSprite.INVISIBLE_ALPHA)
        }
        break
      case 'PARALYSED':
        this.paused = true
        break
      case 'FROZEN':
        this.iceBlock = IceBlock.freeze(this)
        this.paused = true
        break
      case 'ILLUMINATED':
        this.halo = new TorchHalo(this)
        late.GameScene.effect(this.halo)
        break
    }
  }

  public remove(state: CharSpriteState): void {
    switch (state) {
      case 'BURNING':
        if (this.burning !== null) {
          this.burning.on = false
          this.burning = null
        }
        break
      case 'LEVITATING':
        if (this.levitation !== null) {
          this.levitation.on = false
          this.levitation = null
        }
        break
      case 'INVISIBLE':
        this.setAlpha(1)
        break
      case 'PARALYSED':
        this.paused = false
        break
      case 'FROZEN':
        if (this.iceBlock !== null) {
          this.iceBlock.melt()
          this.iceBlock = null
        }
        this.paused = false
        break
      case 'ILLUMINATED':
        // The halo erases itself once it has shrunk away.
        this.halo?.putOut()
        break
    }
  }

  public override update(): void {
    super.update()

    if (this.paused && this.listener !== null) {
      this.listener.onComplete(this.curAnim as Animation)
    }

    if (this.flashTime > 0 && (this.flashTime -= Game.elapsed) <= 0) {
      this.resetColor()
    }

    if (this.burning !== null) {
      this.burning.visible = this.visible
    }
    if (this.levitation !== null) {
      this.levitation.visible = this.visible
    }
    if (this.sleeping) {
      this.showSleep()
    } else {
      this.hideSleep()
    }
  }

  private emo: EmoIcon | null = null
  private iceBlock: IceBlock | null = null
  private halo: TorchHalo | null = null

  public showSleep(): void {
    if (this.emo instanceof Sleep) {
      return
    }
    this.emo?.killAndErase()
    this.emo = new Sleep(this)
  }

  public hideSleep(): void {
    if (this.emo instanceof Sleep) {
      this.emo.killAndErase()
      this.emo = null
    }
  }

  public showAlert(): void {
    if (this.emo instanceof Alert) {
      return
    }
    this.emo?.killAndErase()
    this.emo = new Alert(this)
  }

  public hideAlert(): void {
    if (this.emo instanceof Alert) {
      this.emo.killAndErase()
      this.emo = null
    }
  }

  /**
   * Upstream overloads `onComplete( Tweener )` and `onComplete( Animation )` to
   * serve as both listener kinds. TypeScript cannot overload by type, so one
   * method dispatches on its argument — and still satisfies both interfaces.
   */
  public onComplete(arg: Tweener | Animation | null): void {
    if (arg instanceof Tweener) {
      if (arg === this.jumpTweener) {
        if (this.visible && this.ch !== null && late.Level.water[this.ch.pos] && !this.ch.flying) {
          late.GameScene.ripple(this.ch.pos)
        }
        if (this.jumpCallback !== null) {
          this.jumpCallback.call()
        }
      } else if (arg === this.motion) {
        this.isMoving = false

        this.motion.killAndErase()
        this.motion = null
      }
      return
    }

    const anim = arg
    if (this.animCallback !== null) {
      const callback = this.animCallback
      this.animCallback = null
      callback.call()
    } else {
      if (anim !== null && anim === this.attackAnim) {
        this.idle()
        this.ch?.onAttackComplete()
      } else if (anim !== null && anim === this.operateAnim) {
        this.idle()
        this.ch?.onOperateComplete()
      }
    }
  }
}

/** A tween along a parabola, `height` pixels high at its midpoint. */
class JumpTweener extends Tweener {
  public visual: Visual

  public start: PointF
  public end: PointF

  public height: number

  constructor(visual: Visual, pos: PointF, height: number, time: number) {
    super(visual, time)

    this.visual = visual
    this.start = visual.point()
    this.end = pos

    this.height = height
  }

  protected override updateValues(progress: number): void {
    this.visual.setPoint(
      PointF.inter(this.start, this.end, progress).offset(0, -this.height * 4 * progress * (1 - progress)),
    )
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.CharSprite', CharSprite)
