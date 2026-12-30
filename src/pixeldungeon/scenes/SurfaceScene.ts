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

import { VisualRandom } from '@/watabou/utils/VisualRandom'
import { Matrix } from '@/watabou/gl/Matrix'
import { Quad } from '@/watabou/gl/Quad'
import type { SmartTexture } from '@/watabou/gltextures/SmartTexture'
import { Gradient } from '@/watabou/gltextures/Gradient'
import type { Touch } from '@/watabou/input/Touchscreen'
import { Camera } from '@/watabou/noosa/Camera'
import { ColorBlock } from '@/watabou/noosa/ColorBlock'
import { Game } from '@/watabou/noosa/Game'
import { Group } from '@/watabou/noosa/Group'
import { Image } from '@/watabou/noosa/Image'
import type { RectF } from '@/java/RectF'
import { Animation, type AnimationListener, MovieClip } from '@/watabou/noosa/MovieClip'
import { NoosaScript } from '@/watabou/noosa/NoosaScript'
import { TextureFilm } from '@/watabou/noosa/TextureFilm'
import { TouchArea } from '@/watabou/noosa/TouchArea'
import { Visual } from '@/watabou/noosa/Visual'
import { Music } from '@/watabou/noosa/audio/Music'
import { Assets } from '@/pixeldungeon/Assets'
import { Badges } from '@/pixeldungeon/Badges'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { HeroClass } from '@/pixeldungeon/actors/hero/HeroClass'
import { bindLate, late } from '@/pixeldungeon/late'
import { Archs } from '@/pixeldungeon/ui/Archs'
import { RedButton } from '@/pixeldungeon/ui/RedButton'
import { PixelScene } from './PixelScene'
import { TitleScene } from './TitleScene'

const FRAME_WIDTH = 88
const FRAME_HEIGHT = 125

const FRAME_MARGIN_TOP = 9
const FRAME_MARGIN_X = 4

const BUTTON_HEIGHT = 20

const SKY_WIDTH = 80
const SKY_HEIGHT = 112

const NSTARS = 100
const NCLOUDS = 5

/**
 * Out of the dungeon with the Amulet: the hero and a pet under the open sky,
 * by day or by night as the real clock says, and a Game Over button.
 */
export class SurfaceScene extends PixelScene {
  private viewport!: Camera

  public override create(): void {
    super.create()

    Music.INSTANCE.play(Assets.HAPPY, true)
    Music.INSTANCE.volume(1)

    PixelScene.uiCamera.visible = false

    const w = Camera.main.width
    const h = Camera.main.height

    const archs = new Archs()
    archs.reversed = true
    archs.setSize(w, h)
    this.add(archs)

    const vx = PixelScene.alignUI((w - SKY_WIDTH) / 2)
    const vy = PixelScene.alignUI((h - SKY_HEIGHT - BUTTON_HEIGHT) / 2)

    const s = Camera.main.cameraToScreen(vx, vy)
    this.viewport = new Camera(s.x, s.y, SKY_WIDTH, SKY_HEIGHT, PixelScene.defaultZoom)
    Camera.add(this.viewport)

    const window = new Group()
    window.camera = this.viewport
    this.add(window)

    const dayTime = !Dungeon.nightMode

    const sky = new Sky(dayTime)
    sky.scale.set(SKY_WIDTH, SKY_HEIGHT)
    window.add(sky)

    if (!dayTime) {
      for (let i = 0; i < NSTARS; i++) {
        const size = VisualRandom.Float()
        const star = new ColorBlock(size, size, 0xffffffff)
        star.x = VisualRandom.FloatMax(SKY_WIDTH) - size / 2
        star.y = VisualRandom.FloatMax(SKY_HEIGHT) - size / 2
        star.am = size * (1 - star.y / SKY_HEIGHT)
        window.add(star)
      }
    }

    const range = (SKY_HEIGHT * 2) / 3
    for (let i = 0; i < NCLOUDS; i++) {
      const cloud = new Cloud(
        (NCLOUDS - 1 - i) * (range / NCLOUDS) + VisualRandom.FloatMax(range / NCLOUDS),
        dayTime,
      )
      window.add(cloud)
    }

    const nPatches = Math.trunc(sky.getWidth() / GrassPatch.WIDTH + 1)

    for (let i = 0; i < nPatches * 4; i++) {
      const patch = new GrassPatch(((i - 0.75) * GrassPatch.WIDTH) / 4, SKY_HEIGHT + 1, dayTime)
      patch.brightness(dayTime ? 0.7 : 0.4)
      window.add(patch)
    }

    const a = new Avatar(Dungeon.hero?.heroClass ?? 'WARRIOR')
    a.x = PixelScene.alignUI((SKY_WIDTH - a.width) / 2)
    a.y = SKY_HEIGHT - a.height
    window.add(a)

    const pet = new Pet()
    pet.rm = pet.gm = pet.bm = 1.2
    pet.x = SKY_WIDTH / 2 + 2
    pet.y = SKY_HEIGHT - pet.height
    window.add(pet)

    window.add(
      new (class extends TouchArea {
        protected override onClick(_touch: Touch): void {
          pet.jump()
        }
      })(sky),
    )

    for (let i = 0; i < nPatches; i++) {
      const patch = new GrassPatch((i - 0.5) * GrassPatch.WIDTH, SKY_HEIGHT, dayTime)
      patch.brightness(dayTime ? 1.0 : 0.8)
      window.add(patch)
    }

    const frame = new Image(Assets.SURFACE)
    frame.frameRegion(0, 0, FRAME_WIDTH, FRAME_HEIGHT)
    frame.x = vx - FRAME_MARGIN_X
    frame.y = vy - FRAME_MARGIN_TOP
    this.add(frame)

    if (dayTime) {
      a.brightness(1.2)
      pet.brightness(1.2)
    } else {
      frame.hardlightColor(0xddeeff)
    }

    const gameOver = new (class extends RedButton {
      protected override onClick(): void {
        Game.switchScene(TitleScene)
      }
    })('Game Over')
    gameOver.setSize(SKY_WIDTH - FRAME_MARGIN_X * 2, BUTTON_HEIGHT)
    gameOver.setPos(frame.x + FRAME_MARGIN_X * 2, frame.y + frame.height + 4)
    this.add(gameOver)

    Badges.validateHappyEnd()

    this.fadeIn()
  }

  public override destroy(): void {
    Badges.saveGlobal()

    Camera.remove(this.viewport)
    super.destroy()
  }

  /** There is no going back. */
  protected override onBackPressed(): void {}
}

/** A vertical gradient: blue day, or a dark blue night. */
class Sky extends Visual {
  private static readonly day = [0xff4488ff, 0xffcceeff]
  private static readonly night = [0xff001155, 0xff335980]

  private texture: SmartTexture
  private vertices: Float32Array

  constructor(dayTime: boolean) {
    super(0, 0, 1, 1)

    this.texture = new Gradient(dayTime ? Sky.day : Sky.night)

    // x, y, u, v for the four corners: the gradient runs top to bottom.
    this.vertices = Quad.create()
    this.vertices.set([0, 0, 0.25, 0, 1, 0, 0.25, 1, 1, 1, 0.75, 1, 0, 1, 0.75, 0])
  }

  public override draw(): void {
    super.draw()

    const script = NoosaScript.get()

    this.texture.bind()

    script.setCamera(this.getCamera())

    script.uModel.valueM4(this.matrix)
    script.lighting(this.rm, this.gm, this.bm, this.am, this.ra, this.ga, this.ba, this.aa)

    script.drawQuad(this.vertices)
  }
}

/** One of three clouds, drifting across, never the same one twice running. */
class Cloud extends Image {
  private static lastIndex = -1

  constructor(y: number, dayTime: boolean) {
    super(Assets.SURFACE)

    let index: number
    do {
      index = VisualRandom.Int(3)
    } while (index === Cloud.lastIndex)

    switch (index) {
      case 0:
        this.frameRegion(88, 0, 49, 20)
        break
      case 1:
        this.frameRegion(88, 20, 49, 22)
        break
      case 2:
        this.frameRegion(88, 42, 50, 18)
        break
    }

    Cloud.lastIndex = index

    this.y = y

    this.scale.setBoth(1 - y / SKY_HEIGHT)
    this.x = VisualRandom.FloatMax(SKY_WIDTH + this.getWidth()) - this.getWidth()
    this.speed.x = this.scale.x * (dayTime ? +8 : -8)

    if (dayTime) {
      this.tintColor(0xcceeff, 1 - this.scale.y)
    } else {
      this.rm = this.gm = this.bm = +3.0
      this.ra = this.ga = this.ba = -2.1
    }
  }

  public override update(): void {
    super.update()
    if (this.speed.x > 0 && this.x > SKY_WIDTH) {
      this.x = -this.getWidth()
    } else if (this.speed.x < 0 && this.x < -this.getWidth()) {
      this.x = SKY_WIDTH
    }
  }
}

/** The hero's portrait, from the avatars sheet. */
class Avatar extends Image {
  private static readonly WIDTH = 24
  private static readonly HEIGHT = 28

  constructor(cl: HeroClass) {
    super(Assets.AVATARS)
    this.frame(
      TextureFilm.grid(this.texture, Avatar.WIDTH, Avatar.HEIGHT).get(
        late.HeroClasses.def(cl).avatar,
      ) as RectF,
    )
  }
}

/** The pet, which jumps when the sky is tapped. */
class Pet extends MovieClip implements AnimationListener {
  private idleAnim: Animation
  private jumpAnim: Animation

  constructor() {
    super(Assets.PET)

    const frames = TextureFilm.grid(this.texture, 16, 16)

    this.idleAnim = new Animation(2, true).framesFrom(frames, 0, 0, 0, 0, 0, 0, 1)

    this.jumpAnim = new Animation(10, false).framesFrom(frames, 2, 3, 4, 5, 6)

    this.listener = this

    this.play(this.idleAnim)
  }

  public jump(): void {
    this.play(this.jumpAnim)
  }

  public onComplete(anim: Animation): void {
    if (anim === this.jumpAnim) {
      this.play(this.idleAnim)
    }
  }
}

/** A tuft of grass that sways; the front row sways the other way. */
class GrassPatch extends Image {
  public static readonly WIDTH = 16
  public static readonly HEIGHT = 14

  private tx: number
  private ty: number

  private a = VisualRandom.FloatMax(5)
  /**
   * Upstream's own `angle`, which hides Visual's; renamed, since TypeScript
   * has no field hiding. The patch itself never rotates, only skews.
   */
  private swayAngle = 0

  private forward: boolean

  constructor(tx: number, ty: number, forward: boolean) {
    super(Assets.SURFACE)

    this.frameRegion(88 + VisualRandom.Int(4) * GrassPatch.WIDTH, 60, GrassPatch.WIDTH, GrassPatch.HEIGHT)

    this.tx = tx
    this.ty = ty

    this.forward = forward
  }

  public override update(): void {
    super.update()
    this.a += VisualRandom.FloatMax(Game.elapsed * 5)
    this.swayAngle = (2 + Math.cos(this.a)) * (this.forward ? +0.2 : -0.2)

    this.scale.y = Math.cos(this.swayAngle)

    this.x = this.tx + Math.tan(this.swayAngle) * this.width
    this.y = this.ty - this.scale.y * this.height
  }

  protected override updateMatrix(): void {
    super.updateMatrix()
    Matrix.skewX(this.matrix, this.swayAngle / Matrix.G2RAD)
  }
}

bindLate('SurfaceScene', SurfaceScene)
