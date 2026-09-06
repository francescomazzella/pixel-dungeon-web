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
import type { Camera } from '../Camera'
import { Tweener } from './Tweener'

export class CameraScrollTweener extends Tweener {
  // In Java this field merely *hides* Gizmo's `camera`; in TypeScript the two
  // become one property. Harmless: a tweener is never drawn, so nothing reads
  // the inherited meaning ("which camera renders me").
  public override camera: Camera

  public start: PointF
  public end: PointF

  constructor(camera: Camera, pos: PointF, time: number) {
    super(camera, time)

    this.camera = camera
    this.start = camera.scroll
    this.end = pos
  }

  protected override updateValues(progress: number): void {
    this.camera.scroll = PointF.inter(this.start, this.end, progress)
  }
}
