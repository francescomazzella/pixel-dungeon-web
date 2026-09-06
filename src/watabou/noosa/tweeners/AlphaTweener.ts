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

import type { Visual } from '../Visual'
import { Tweener } from './Tweener'

export class AlphaTweener extends Tweener {
  public image: Visual

  public start: number
  public delta: number

  constructor(image: Visual, alpha: number, time: number) {
    super(image, time)

    this.image = image
    this.start = image.alpha()
    this.delta = alpha - this.start
  }

  protected override updateValues(progress: number): void {
    this.image.setAlpha(this.start + this.delta * progress)
  }
}
