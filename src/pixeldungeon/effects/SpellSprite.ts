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

import type { RectF } from '@/java/RectF'
import { Game } from '@/watabou/noosa/Game'
import { Image } from '@/watabou/noosa/Image'
import { TextureFilm } from '@/watabou/noosa/TextureFilm'
import { Assets } from '@/pixeldungeon/Assets'
import type { Char } from '@/pixeldungeon/actors/Char'
import { GameScene } from '@/pixeldungeon/scenes/GameScene'

type Phase = 'FADE_IN' | 'STATIC' | 'FADE_OUT'

/** An icon that rises over a character's head for a moment: food, map, charge, mastery. */
export class SpellSprite extends Image {
  public static readonly FOOD = 0
  public static readonly MAP = 1
  public static readonly CHARGE = 2
  public static readonly MASTERY = 3

  private static readonly SIZE = 16

  private static readonly FADE_IN_TIME = 0.2
  private static readonly STATIC_TIME = 0.8
  private static readonly FADE_OUT_TIME = 0.4

  private static film: TextureFilm | null = null

  private target: Char = null as unknown as Char

  private phase: Phase = 'FADE_IN'
  private duration = 0
  private passed = 0

  private static readonly all = new Map<Char, SpellSprite>()

  constructor() {
    super()
    this.setTexture(Assets.SPELL_ICONS)

    if (SpellSprite.film === null) {
      SpellSprite.film = TextureFilm.grid(this.texture, SpellSprite.SIZE)
    }
  }

  public reset(index: number): void {
    this.frame((SpellSprite.film as TextureFilm).get(index) as RectF)
    this.origin.set(this.width / 2, this.height / 2)

    this.phase = 'FADE_IN'

    this.duration = SpellSprite.FADE_IN_TIME
    this.passed = 0
  }

  public override update(): void {
    super.update()

    const sprite = this.target.sprite
    if (sprite !== null) {
      this.x = sprite.center().x - SpellSprite.SIZE / 2
      this.y = sprite.y - SpellSprite.SIZE
    }

    switch (this.phase) {
      case 'FADE_IN':
        this.setAlpha(this.passed / this.duration)
        this.scale.setBoth(this.passed / this.duration)
        break
      case 'STATIC':
        break
      case 'FADE_OUT':
        this.setAlpha(1 - this.passed / this.duration)
        break
    }

    if ((this.passed += Game.elapsed) > this.duration) {
      switch (this.phase) {
        case 'FADE_IN':
          this.phase = 'STATIC'
          this.duration = SpellSprite.STATIC_TIME
          break
        case 'STATIC':
          this.phase = 'FADE_OUT'
          this.duration = SpellSprite.FADE_OUT_TIME
          break
        case 'FADE_OUT':
          this.kill()
          break
      }

      this.passed = 0
    }
  }

  public override kill(): void {
    super.kill()
    SpellSprite.all.delete(this.target)
  }

  public static show(ch: Char, index: number): void {
    if (ch.sprite === null || !ch.sprite.visible) {
      return
    }

    const old = SpellSprite.all.get(ch)
    if (old !== undefined) {
      old.kill()
    }

    const sprite = GameScene.spellSprite()
    if (sprite === null) {
      return
    }
    sprite.revive()
    sprite.reset(index)
    sprite.target = ch
    SpellSprite.all.set(ch, sprite)
  }
}
