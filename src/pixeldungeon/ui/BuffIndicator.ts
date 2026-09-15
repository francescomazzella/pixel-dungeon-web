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
import type { SmartTexture } from '@/watabou/gltextures/SmartTexture'
import { TextureCache } from '@/watabou/gltextures/TextureCache'
import { Image } from '@/watabou/noosa/Image'
import { TextureFilm } from '@/watabou/noosa/TextureFilm'
import { AlphaTweener } from '@/watabou/noosa/tweeners/AlphaTweener'
import { Component } from '@/watabou/noosa/ui/Component'
import { SparseArray } from '@/watabou/utils/SparseArray'
import { Assets } from '@/pixeldungeon/Assets'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Char } from '@/pixeldungeon/actors/Char'

/** A row of small icons, one per buff with an icon; a buff that ends grows and fades out. */
export class BuffIndicator extends Component {
  public static readonly NONE = -1

  public static readonly MIND_VISION = 0
  public static readonly LEVITATION = 1
  public static readonly FIRE = 2
  public static readonly POISON = 3
  public static readonly PARALYSIS = 4
  public static readonly HUNGER = 5
  public static readonly STARVATION = 6
  public static readonly SLOW = 7
  public static readonly OOZE = 8
  public static readonly AMOK = 9
  public static readonly TERROR = 10
  public static readonly ROOTS = 11
  public static readonly INVISIBLE = 12
  public static readonly SHADOWS = 13
  public static readonly WEAKNESS = 14
  public static readonly FROST = 15
  public static readonly BLINDNESS = 16
  public static readonly COMBO = 17
  public static readonly FURY = 18
  public static readonly HEALING = 19
  public static readonly ARMOR = 20
  public static readonly HEART = 21
  public static readonly LIGHT = 22
  public static readonly CRIPPLE = 23
  public static readonly BARKSKIN = 24
  public static readonly IMMUNITY = 25
  public static readonly BLEEDING = 26
  public static readonly MARK = 27
  public static readonly DEFERRED = 28
  public static readonly VERTIGO = 29
  public static readonly RAGE = 30
  public static readonly SACRIFICE = 31

  public static readonly SIZE = 7

  private static heroInstance: BuffIndicator | null = null

  private texture!: SmartTexture
  private film!: TextureFilm

  private icons = new SparseArray<Image>()

  private ch: Char

  constructor(ch: Char) {
    super()

    this.ch = ch
    if (ch === (Dungeon.hero as Char | null)) {
      BuffIndicator.heroInstance = this
    }
  }

  public override destroy(): void {
    super.destroy()

    if (this === BuffIndicator.heroInstance) {
      BuffIndicator.heroInstance = null
    }
  }

  protected override createChildren(): void {
    this.texture = TextureCache.get(Assets.BUFFS_SMALL)
    this.film = TextureFilm.grid(this.texture, BuffIndicator.SIZE, BuffIndicator.SIZE)
  }

  protected override layout(): void {
    this.clear()

    const newIcons = new SparseArray<Image>()

    for (const buff of this.ch.buffs()) {
      const icon = buff.icon()
      if (icon !== BuffIndicator.NONE) {
        const img = new Image(this.texture)
        img.frame(this.film.get(icon) as RectF)
        img.x = this.x + this.length * (BuffIndicator.SIZE + 2)
        img.y = this.y
        this.add(img)

        newIcons.put(icon, img)
      }
    }

    for (const key of this.icons.keyArray()) {
      if (newIcons.get(key) === null) {
        const icon = this.icons.get(key) as Image
        icon.origin.setBoth(BuffIndicator.SIZE / 2)
        this.add(icon)
        this.add(new FadeOut(icon))
      }
    }

    this.icons = newIcons
  }

  public static refreshHero(): void {
    // `layout` is protected; the hero's indicator refreshes itself from here.
    ;(BuffIndicator.heroInstance as unknown as { layout(): void } | null)?.layout()
  }
}

/** Upstream's anonymous AlphaTweener: the ended buff's icon swells as it fades. */
class FadeOut extends AlphaTweener {
  constructor(icon: Image) {
    super(icon, 0, 0.6)
  }

  protected override updateValues(progress: number): void {
    super.updateValues(progress)
    ;(this.image as Image).scale.setBoth(1 + 5 * progress)
  }
}
