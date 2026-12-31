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

import { Random } from '@/watabou/utils/Random'
import { Dungeon } from '@/pixeldungeon/Dungeon'
import type { Char } from '@/pixeldungeon/actors/Char'
import type { Hero } from '@/pixeldungeon/actors/hero/Hero'
import type { Mob } from '@/pixeldungeon/actors/mobs/Mob'
import { Level } from '@/pixeldungeon/levels/Level'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'
import type { CharSprite } from '@/pixeldungeon/sprites/CharSprite'
import { DangerIndicator } from './DangerIndicator'
import { HealthIndicator } from './HealthIndicator'
import { Tag } from './Tag'

/** The tag showing the adjacent enemy the hero would hit; tapping it attacks. */
export class AttackIndicator extends Tag {
  private static readonly ENABLED = 1.0
  private static readonly DISABLED = 0.3

  private static instance: AttackIndicator | null = null

  private sprite: CharSprite | null = null

  private static lastTarget: Mob | null = null
  private candidates: Mob[] = []

  private enabled = true

  constructor() {
    super(DangerIndicator.COLOR)

    AttackIndicator.instance = this

    this.setSize(24, 24)
    this.setVisible(false)
    this.enable(false)
  }

  protected override layout(): void {
    super.layout()

    const sprite = this.sprite
    // `layout` can run from Tag's constructor, before this class's fields exist.
    if (sprite !== null && sprite !== undefined) {
      sprite.x = this.x + (this.width - sprite.width) / 2
      sprite.y = this.y + (this.height - sprite.height) / 2
      PixelScene.alignVisual(sprite)
    }
  }

  public override update(): void {
    super.update()

    const hero = Dungeon.hero as Hero
    if (hero.isAlive()) {
      if (!hero.ready) {
        this.enable(false)
      }
    } else {
      this.setVisible(false)
      this.enable(false)
    }
  }

  private checkEnemies(): void {
    const hero = Dungeon.hero as Hero
    const heroPos = hero.pos
    this.candidates.length = 0
    const v = hero.countVisibleEnemies()
    for (let i = 0; i < v; i++) {
      const mob = hero.visibleEnemy(i)
      if (Level.adjacent(heroPos, mob.pos)) {
        this.candidates.push(mob)
      }
    }

    const lastTarget = AttackIndicator.lastTarget
    if (lastTarget === null || !this.candidates.includes(lastTarget)) {
      if (this.candidates.length === 0) {
        AttackIndicator.lastTarget = null
      } else {
        AttackIndicator.lastTarget = Random.elementOf(this.candidates)
        this.updateImage()
        this.flash()
      }
    } else {
      if (!this.bg.visible) {
        this.flash()
      }
    }

    this.setVisible(AttackIndicator.lastTarget !== null)
    this.enable(this.bg.visible)
  }

  private updateImage(): void {
    if (this.sprite !== null) {
      this.sprite.killAndErase()
      this.sprite = null
    }

    const target = AttackIndicator.lastTarget
    if (target === null) {
      return
    }

    this.sprite = new target.spriteClass()
    this.sprite.idle()
    this.sprite.paused = true
    this.add(this.sprite)

    this.sprite.x = this.x + (this.width - this.sprite.width) / 2 + 1
    this.sprite.y = this.y + (this.height - this.sprite.height) / 2
    PixelScene.alignVisual(this.sprite)
  }

  private enable(value: boolean): void {
    this.enabled = value
    this.sprite?.setAlpha(value ? AttackIndicator.ENABLED : AttackIndicator.DISABLED)
  }

  /** Upstream `visible( boolean )`; renamed, it collides with the `visible` field. */
  private setVisible(value: boolean): void {
    this.bg.visible = value
    if (this.sprite !== null) {
      this.sprite.visible = value
    }
  }

  protected override onClick(): void {
    const target = AttackIndicator.lastTarget
    if (this.enabled && target !== null) {
      ;(Dungeon.hero as Hero).handle(target.pos)
    }
  }

  /** The target the button would strike. Web addition (the strike key). */
  public static current(): Mob | null {
    return AttackIndicator.lastTarget
  }

  public static target(target: Char | null): void {
    AttackIndicator.lastTarget = target as Mob | null
    AttackIndicator.instance?.updateImage()

    HealthIndicator.instance?.setTarget(target)
  }

  public static updateState(): void {
    AttackIndicator.instance?.checkEnemies()
  }
}
