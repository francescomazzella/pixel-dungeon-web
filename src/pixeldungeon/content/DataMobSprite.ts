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

import type { NoArgType } from '@/java/lang'
import { registerClass } from '@/java/registry'
import { Animation } from '@/watabou/noosa/MovieClip'
import { TextureFilm } from '@/watabou/noosa/TextureFilm'
import { Sample } from '@/watabou/noosa/audio/Sample'
import { Assets } from '@/pixeldungeon/Assets'
import { MagicMissile } from '@/pixeldungeon/effects/MagicMissile'
import { MobSprite } from '@/pixeldungeon/sprites/MobSprite'
import { Content } from './Content'
import type { AnimDef, LookDef } from './types'

/**
 * A mob's sprite from data: a texture cut into a grid, and the animations
 * its entry's `look` lists. A ranged mob's bolt flies in the style its
 * `bolt` names. Each id gets its own subclass (`Content.lookClass`).
 *
 * Web addition (PORTING.md, "Divergences"); no upstream counterpart.
 */
export class DataMobSprite extends MobSprite {
  public static classFor(id: string): NoArgType<DataMobSprite> {
    const cls = class extends DataMobSprite {
      constructor() {
        super(id)
      }
    }
    Object.defineProperty(cls, 'name', { value: id + ' sprite' })
    registerClass(id + '#sprite', cls)
    return cls
  }

  private readonly look: LookDef
  private readonly mobId: string

  constructor(id: string) {
    super()
    this.mobId = id
    const look = Content.mob(id).look
    if (look === undefined) {
      throw new Error(`Mob "${id}" has no look in its content`)
    }
    this.look = look

    this.setTexture(look.texture)
    const frames = TextureFilm.grid(this.texture, look.frame[0], look.frame[1])
    const anim = (a: AnimDef): Animation =>
      new Animation(a.fps, a.loop === true).framesFrom(frames, ...a.frames)

    this.idleAnim = anim(look.idle)
    this.runAnim = anim(look.run)
    this.attackAnim = anim(look.attack)
    this.zapAnim = look.zap !== undefined ? anim(look.zap) : this.attackAnim.clone()
    this.dieAnim = anim(look.die)

    this.play(this.idleAnim)
  }

  /** It draws its mob's bolt (DataMob asks, for sprites that do not). */
  public readonly drawsBolts = true

  public override zap(cell: number): void {
    const ch = this.ch
    if (ch === null) {
      return
    }
    this.turnTo(ch.pos, cell)
    this.play(this.zapAnim)

    const onArrive = { call: () => (ch as unknown as { onZapComplete(): void }).onZapComplete() }
    const missile = Content.mob(this.mobId).bolt?.missile ?? 'shadow'
    if (this.parent !== null) {
      MagicMissile[missile](this.parent, ch.pos, cell, onArrive)
    } else {
      onArrive.call()
    }
    Sample.INSTANCE.play(Assets.SND_ZAP)
  }

  public override onComplete(anim: Animation): void {
    if (anim === this.zapAnim) {
      this.idle()
    }
    super.onComplete(anim)
  }

  public override blood(): number {
    return this.look.blood !== undefined ? 0xff000000 | this.look.blood : super.blood()
  }
}

Content.useDataSprites(DataMobSprite.classFor)
