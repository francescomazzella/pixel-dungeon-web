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

import { PointF } from '@/watabou/utils/PointF'
import type { Visual } from '../Visual'
import { Tweener } from './Tweener'

export class ScaleTweener extends Tweener {
  public visual: Visual

  public start: PointF
  public end: PointF

  constructor(visual: Visual, scale: PointF, time: number) {
    super(visual, time)

    this.visual = visual
    this.start = visual.scale
    this.end = scale
  }

  protected override updateValues(progress: number): void {
    this.visual.scale = PointF.inter(this.start, this.end, progress)
  }
}
