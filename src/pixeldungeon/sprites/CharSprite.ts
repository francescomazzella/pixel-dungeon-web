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

import { notPorted, skipped } from '@/java/notPorted'
import { MovieClip } from '@/watabou/noosa/MovieClip'
import { PointF } from '@/watabou/utils/PointF'
import type { Char } from '@/pixeldungeon/actors/Char'

/** Upstream `CharSprite.State`. */
export type CharSpriteState = 'BURNING' | 'LEVITATING' | 'INVISIBLE' | 'PARALYSED' | 'FROZEN' | 'ILLUMINATED'

/**
 * PARTIAL PORT — vertical slice.
 *
 * Only what `Actor` and `Char` touch while walking a level is implemented:
 * `isMoving`, position/visibility, and the state set. The visual effects
 * (status text, blood bursts, flashes, the emitters behind each state) are
 * stubbed; see PORTING.md.
 */
export class CharSprite extends MovieClip {
  public static readonly DEFAULT = 0xffffff
  public static readonly POSITIVE = 0x00ff00
  public static readonly NEGATIVE = 0xff0000
  public static readonly WARNING = 0xff8800
  public static readonly NEUTRAL = 0xffff00

  public isMoving = false

  public ch: Char | null = null

  protected states = new Set<CharSpriteState>()

  public link(ch: Char): void {
    this.ch = ch
    ch.sprite = this
  }

  public add(state: CharSpriteState): void {
    this.states.add(state)
    skipped(`CharSprite.add(${state}) visual effect`)
  }

  public remove(state: CharSpriteState): void {
    this.states.delete(state)
  }

  public has(state: CharSpriteState): boolean {
    return this.states.has(state)
  }

  public showStatus(color: number, text: string): void {
    skipped('CharSprite.showStatus floating text')
  }

  public idle(): void {
    skipped('CharSprite.idle animation')
  }

  public die(): void {
    skipped('CharSprite.die animation')
  }

  public flash(): void {
    skipped('CharSprite.flash')
  }

  public bloodBurstA(from: PointF, damage: number): void {
    skipped('CharSprite.bloodBurstA')
  }

  public turnTo(from: number, to: number): void {
    skipped('CharSprite.turnTo')
  }

  public attack(cell: number, callback: () => void): void {
    notPorted('CharSprite.attack')
  }

  public override destroy(): void {
    super.destroy()
    this.ch = null
  }
}
