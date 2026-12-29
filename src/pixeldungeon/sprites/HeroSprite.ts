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
import { TextureCache } from '@/watabou/gltextures/TextureCache'
import { Camera } from '@/watabou/noosa/Camera'
import { Image } from '@/watabou/noosa/Image'
import { Animation } from '@/watabou/noosa/MovieClip'
import { TextureFilm } from '@/watabou/noosa/TextureFilm'
import type { Callback } from '@/watabou/utils/misc'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { HeroClass } from '@/pixeldungeon/actors/hero/HeroClass'
import { late } from '@/pixeldungeon/late'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import { CharSprite } from './CharSprite'
import { registerClass } from '@/java/registry'

/**
 * The hero. Every class shares one sheet layout: a column of rows, one per armour
 * tier, each holding the same sequence of animation frames.
 */
export class HeroSprite extends CharSprite {
  private static readonly FRAME_WIDTH = 12
  private static readonly FRAME_HEIGHT = 15

  private static readonly RUN_FRAMERATE = 20

  private static tiersFilm: TextureFilm | null = null

  private fly: Animation | null = null
  private readAnim: Animation | null = null

  constructor() {
    super()

    const hero = Dungeon.hero
    if (hero === null) {
      throw new Error('HeroSprite: there is no hero')
    }
    this.link(hero)

    this.setTexture(late.HeroClasses.spritesheet(hero.heroClass))
    this.updateArmor()

    this.idle()
  }

  private hero(): Hero {
    return this.ch as Hero
  }

  public updateArmor(): void {
    const film = TextureFilm.sub(
      HeroSprite.tiers(),
      this.hero().tier(),
      HeroSprite.FRAME_WIDTH,
      HeroSprite.FRAME_HEIGHT,
    )

    this.idleAnim = new Animation(1, true).framesFrom(film, 0, 0, 0, 1, 0, 0, 1, 1)

    this.runAnim = new Animation(HeroSprite.RUN_FRAMERATE, true).framesFrom(film, 2, 3, 4, 5, 6, 7)

    this.dieAnim = new Animation(20, false).framesFrom(film, 8, 9, 10, 11, 12, 11)

    this.attackAnim = new Animation(15, false).framesFrom(film, 13, 14, 15, 0)

    this.zapAnim = this.attackAnim.clone()

    this.operateAnim = new Animation(8, false).framesFrom(film, 16, 17, 16, 17)

    this.fly = new Animation(1, true).framesFrom(film, 18)

    this.readAnim = new Animation(20, false).framesFrom(film, 19, 20, 20, 20, 20, 20, 20, 20, 20, 19)
  }

  public override place(p: number): void {
    super.place(p)
    Camera.main.target = this
  }

  public override move(from: number, to: number): void {
    super.move(from, to)
    if (this.ch !== null && this.ch.flying) {
      this.play(this.fly)
    }
    Camera.main.target = this
  }

  public override jump(from: number, to: number, callback: Callback): void {
    super.jump(from, to, callback)
    this.play(this.fly)
  }

  public read(): void {
    this.animCallback = {
      call: (): void => {
        this.idle()
        this.ch?.onOperateComplete()
      },
    }
    this.play(this.readAnim)
  }

  public override update(): void {
    this.sleeping = this.hero().restoreHealth

    super.update()
  }

  /** Speeds the run cycle up for the Freerunner. Returns `on` for chaining into a speed check. */
  public sprint(on: boolean): boolean {
    if (this.runAnim !== null) {
      this.runAnim.delay = on ? 0.625 / HeroSprite.RUN_FRAMERATE : 1 / HeroSprite.RUN_FRAMERATE
    }
    return on
  }

  /** One full-width strip per armour tier. Every class sheet shares the Rogue's layout. */
  public static tiers(): TextureFilm {
    if (HeroSprite.tiersFilm === null) {
      const texture = TextureCache.get(Assets.ROGUE)
      HeroSprite.tiersFilm = TextureFilm.grid(texture, texture.width, HeroSprite.FRAME_HEIGHT)
    }

    return HeroSprite.tiersFilm
  }

  public static avatar(cl: HeroClass, armorTier: number): Image {
    const patch = HeroSprite.tiers().get(armorTier)
    if (patch === undefined) {
      throw new Error(`HeroSprite.avatar: no armour tier ${armorTier}`)
    }
    const avatar = new Image(late.HeroClasses.spritesheet(cl))
    const frame = avatar.texture.uvRect(1, 0, HeroSprite.FRAME_WIDTH, HeroSprite.FRAME_HEIGHT)
    frame.offset(patch.left, patch.top)
    avatar.frame(frame)

    return avatar
  }
}

// Named in content data (content/).
registerClass('com.watabou.pixeldungeon.sprites.HeroSprite', HeroSprite)
