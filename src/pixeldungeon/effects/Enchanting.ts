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

import { Game } from '@/watabou/noosa/Game'
import type { Char } from '@/pixeldungeon/actors/Char'
import type { Item } from '@/pixeldungeon/items/Item'
import { ItemSprite } from '@/pixeldungeon/sprites/ItemSprite'

const SIZE = 16

type Phase = 'FADE_IN' | 'STATIC' | 'FADE_OUT'

const FADE_IN_TIME = 0.2
const STATIC_TIME = 1.0
const FADE_OUT_TIME = 0.4

const ALPHA = 0.6

/**
 * The item floating above a hero as it is enchanted: it swells in, glows in
 * the item's own colour for a second, then swells out and fades.
 */
export class Enchanting extends ItemSprite {
  private glowColor: number
  private target: Char | null = null
  // ItemSprite already has a `phase`; upstream's own takes a longer name.
  private enchantPhase: Phase = 'FADE_IN'
  private duration: number
  private passed: number

  constructor(item: Item) {
    super(item.getImage(), null)

    this.originToCenter()

    this.glowColor = item.glowing()?.color ?? 0xffffff

    this.enchantPhase = 'FADE_IN'
    this.duration = FADE_IN_TIME
    this.passed = 0
  }

  public override update(): void {
    super.update()

    const sprite = this.target?.sprite
    if (sprite != null) {
      this.x = sprite.center().x - SIZE / 2
      this.y = sprite.y - SIZE
    }

    switch (this.enchantPhase) {
      case 'FADE_IN':
        this.setAlpha((this.passed / this.duration) * ALPHA)
        this.scale.set(this.passed / this.duration, this.passed / this.duration)
        break
      case 'STATIC':
        this.tintColor(this.glowColor, (this.passed / this.duration) * 0.8)
        break
      case 'FADE_OUT':
        this.setAlpha((1 - this.passed / this.duration) * ALPHA)
        this.scale.set(1 + this.passed / this.duration, 1 + this.passed / this.duration)
        break
    }

    this.passed += Game.elapsed
    if (this.passed > this.duration) {
      switch (this.enchantPhase) {
        case 'FADE_IN':
          this.enchantPhase = 'STATIC'
          this.duration = STATIC_TIME
          break
        case 'STATIC':
          this.enchantPhase = 'FADE_OUT'
          this.duration = FADE_OUT_TIME
          break
        case 'FADE_OUT':
          this.kill()
          break
      }
      this.passed = 0
    }
  }

  public static show(ch: Char, item: Item): void {
    const sprite = ch.sprite
    if (sprite == null || !sprite.visible) {
      return
    }

    const effect = new Enchanting(item)
    effect.target = ch
    sprite.parent?.add(effect)
  }
}
