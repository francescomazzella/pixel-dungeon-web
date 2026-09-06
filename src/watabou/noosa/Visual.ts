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

import { Matrix } from '@/watabou/gl/Matrix'
import { Point } from '@/watabou/utils/Point'
import { PointF } from '@/watabou/utils/PointF'
import { GameMath } from '@/watabou/utils/misc'
import { Game } from './Game'
import { Gizmo } from './Gizmo'

/**
 * Anything with a position, a transform and a colour.
 *
 * The colour is a multiply/add pair per channel (`rm`..`aa`) applied in the
 * fragment shader as `texture * uColorM + uColorA`, which is how the game does
 * tinting, flashing, invisibility and the death fade without extra passes.
 */
export class Visual extends Gizmo {
  public x: number
  public y: number
  public width: number
  public height: number

  public scale: PointF
  public origin: PointF

  protected matrix: Float32Array

  public rm = 1
  public gm = 1
  public bm = 1
  public am = 1
  public ra = 0
  public ga = 0
  public ba = 0
  public aa = 0

  public speed: PointF
  public acc: PointF

  public angle = 0
  public angularSpeed = 0

  constructor(x: number, y: number, width: number, height: number) {
    super()

    this.x = x
    this.y = y
    this.width = width
    this.height = height

    this.scale = new PointF(1, 1)
    this.origin = new PointF()

    this.matrix = new Float32Array(16)

    this.resetColor()

    this.speed = new PointF()
    this.acc = new PointF()
  }

  public override update(): void {
    this.updateMotion()
  }

  public override draw(): void {
    this.updateMatrix()
  }

  protected updateMatrix(): void {
    const matrix = this.matrix
    Matrix.setIdentity(matrix)
    Matrix.translate(matrix, this.x, this.y)
    Matrix.translate(matrix, this.origin.x, this.origin.y)
    if (this.angle !== 0) {
      Matrix.rotate(matrix, this.angle)
    }
    if (this.scale.x !== 1 || this.scale.y !== 1) {
      Matrix.scale(matrix, this.scale.x, this.scale.y)
    }
    Matrix.translate(matrix, -this.origin.x, -this.origin.y)
  }

  public point(): PointF {
    return new PointF(this.x, this.y)
  }

  public setPoint(p: PointF): PointF {
    this.x = p.x
    this.y = p.y
    return p
  }

  public setPointI(p: Point): Point {
    this.x = p.x
    this.y = p.y
    return p
  }

  public center(): PointF {
    return new PointF(this.x + this.width / 2, this.y + this.height / 2)
  }

  public setCenter(p: PointF): PointF {
    this.x = p.x - this.width / 2
    this.y = p.y - this.height / 2
    return p
  }

  public getWidth(): number {
    return this.width * this.scale.x
  }

  public getHeight(): number {
    return this.height * this.scale.y
  }

  protected updateMotion(): void {
    const elapsed = Game.elapsed

    let d = (GameMath.speed(this.speed.x, this.acc.x, elapsed) - this.speed.x) / 2
    this.speed.x += d
    this.x += this.speed.x * elapsed
    this.speed.x += d

    d = (GameMath.speed(this.speed.y, this.acc.y, elapsed) - this.speed.y) / 2
    this.speed.y += d
    this.y += this.speed.y * elapsed
    this.speed.y += d

    this.angle += this.angularSpeed * elapsed
  }

  public setAlpha(value: number): void {
    this.am = value
    this.aa = 0
  }

  public alpha(): number {
    return this.am + this.aa
  }

  public invert(): void {
    this.rm = this.gm = this.bm = -1
    this.ra = this.ga = this.ba = +1
  }

  public lightness(value: number): void {
    if (value < 0.5) {
      this.rm = this.gm = this.bm = value * 2
      this.ra = this.ga = this.ba = 0
    } else {
      this.rm = this.gm = this.bm = 2 - value * 2
      this.ra = this.ga = this.ba = value * 2 - 1
    }
  }

  public brightness(value: number): void {
    this.rm = this.gm = this.bm = value
  }

  public tint(r: number, g: number, b: number, strength: number): void {
    this.rm = this.gm = this.bm = 1 - strength
    this.ra = r * strength
    this.ga = g * strength
    this.ba = b * strength
  }

  public tintColor(color: number, strength: number): void {
    this.rm = this.gm = this.bm = 1 - strength
    this.ra = (((color >> 16) & 0xff) / 255) * strength
    this.ga = (((color >> 8) & 0xff) / 255) * strength
    this.ba = ((color & 0xff) / 255) * strength
  }

  public color(r: number, g: number, b: number): void {
    this.rm = this.gm = this.bm = 0
    this.ra = r
    this.ga = g
    this.ba = b
  }

  public setColor(color: number): void {
    this.color(((color >> 16) & 0xff) / 255, ((color >> 8) & 0xff) / 255, (color & 0xff) / 255)
  }

  public hardlight(r: number, g: number, b: number): void {
    this.ra = this.ga = this.ba = 0
    this.rm = r
    this.gm = g
    this.bm = b
  }

  public hardlightColor(color: number): void {
    // Upstream omits the & 0xFF on the red channel here, unlike tint/color.
    this.hardlight((color >> 16) / 255, ((color >> 8) & 0xff) / 255, (color & 0xff) / 255)
  }

  public resetColor(): void {
    this.rm = this.gm = this.bm = this.am = 1
    this.ra = this.ga = this.ba = this.aa = 0
  }

  public overlapsPoint(x: number, y: number): boolean {
    return (
      x >= this.x &&
      x < this.x + this.width * this.scale.x &&
      y >= this.y &&
      y < this.y + this.height * this.scale.y
    )
  }

  public overlapsScreenPoint(x: number, y: number): boolean {
    const c = this.getCamera()
    if (c !== null) {
      const p = c.screenToCamera(x, y)
      return this.overlapsPoint(p.x, p.y)
    } else {
      return false
    }
  }

  // true if its bounding box intersects its camera's bounds
  public override isVisible(): boolean {
    const c = this.getCamera()
    if (c === null) {
      return false
    }
    const cx = c.scroll.x
    const cy = c.scroll.y
    const w = this.getWidth()
    const h = this.getHeight()
    return this.x + w >= cx && this.y + h >= cy && this.x < cx + c.width && this.y < cy + c.height
  }
}
