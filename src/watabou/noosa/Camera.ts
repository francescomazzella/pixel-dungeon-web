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

import { VisualRandom } from '@/watabou/utils/VisualRandom'
import { idiv, toInt } from '@/java/lang'
import { Matrix } from '@/watabou/gl/Matrix'
import { Point } from '@/watabou/utils/Point'
import { PointF } from '@/watabou/utils/PointF'
import { Game } from './Game'
import { Gizmo } from './Gizmo'
import type { Visual } from './Visual'

/**
 * Note: upstream has both a `zoom` field and `zoom(...)` methods. As elsewhere in
 * this port the field keeps the bare name; the methods become `setZoom` /
 * `setZoomAt`.
 */
export class Camera extends Gizmo {
  protected static all: Camera[] = []

  protected static invW2 = 0
  protected static invH2 = 0

  public static main: Camera = null as unknown as Camera

  public zoom: number

  public x: number
  public y: number
  public width: number
  public height: number

  public screenWidth: number
  public screenHeight: number

  public matrix: Float32Array

  public scroll: PointF
  public target: Visual | null = null

  private shakeMagX = 10
  private shakeMagY = 10
  private shakeTime = 0
  private shakeDuration = 1

  protected shakeX = 0
  protected shakeY = 0

  /**
   * Recomputes the projection scale from the current framebuffer size.
   *
   * Split out of `reset` because the web can resize the surface at any moment,
   * whereas upstream only ever recomputes this when switching scenes.
   */
  public static updateProjection(): void {
    Camera.invW2 = 2 / Game.width
    Camera.invH2 = 2 / Game.height
  }

  public static reset(newCamera: Camera = Camera.createFullscreen(1)): Camera {
    Camera.updateProjection()

    const length = Camera.all.length
    for (let i = 0; i < length; i++) {
      Camera.all[i].destroy()
    }
    Camera.all.length = 0

    Camera.main = Camera.add(newCamera)
    return Camera.main
  }

  public static add(camera: Camera): Camera {
    Camera.all.push(camera)
    return camera
  }

  public static remove(camera: Camera): Camera {
    const index = Camera.all.indexOf(camera)
    if (index !== -1) {
      Camera.all.splice(index, 1)
    }
    return camera
  }

  public static updateAll(): void {
    const length = Camera.all.length
    for (let i = 0; i < length; i++) {
      const c = Camera.all[i]
      if (c.exists && c.active) {
        c.update()
      }
    }
  }

  public static createFullscreen(zoom: number): Camera {
    const w = Math.ceil(Game.width / zoom)
    const h = Math.ceil(Game.height / zoom)
    return new Camera(
      idiv(toInt(Game.width - w * zoom), 2),
      idiv(toInt(Game.height - h * zoom), 2),
      w,
      h,
      zoom,
    )
  }

  constructor(x: number, y: number, width: number, height: number, zoom: number) {
    super()

    this.x = x
    this.y = y
    this.width = width
    this.height = height
    this.zoom = zoom

    this.screenWidth = toInt(width * zoom)
    this.screenHeight = toInt(height * zoom)

    this.scroll = new PointF()

    this.matrix = new Float32Array(16)
    Matrix.setIdentity(this.matrix)
  }

  public override destroy(): void {
    this.target = null
  }

  /** Upstream `zoom( float )`. */
  public setZoom(value: number): void {
    this.setZoomAt(value, this.scroll.x + idiv(this.width, 2), this.scroll.y + idiv(this.height, 2))
  }

  /** Upstream `zoom( float, float, float )`. */
  public setZoomAt(value: number, fx: number, fy: number): void {
    this.zoom = value
    this.width = toInt(this.screenWidth / value)
    this.height = toInt(this.screenHeight / value)

    this.focusOn(fx, fy)
  }

  public resize(width: number, height: number): void {
    this.width = width
    this.height = height
    this.screenWidth = toInt(width * this.zoom)
    this.screenHeight = toInt(height * this.zoom)
  }

  public override update(): void {
    super.update()

    if (this.target !== null) {
      this.focusOnVisual(this.target)
    }

    if ((this.shakeTime -= Game.elapsed) > 0) {
      const damping = this.shakeTime / this.shakeDuration
      this.shakeX = VisualRandom.FloatRange(-this.shakeMagX, +this.shakeMagX) * damping
      this.shakeY = VisualRandom.FloatRange(-this.shakeMagY, +this.shakeMagY) * damping
    } else {
      this.shakeX = 0
      this.shakeY = 0
    }

    this.updateMatrix()
  }

  public center(): PointF {
    return new PointF(idiv(this.width, 2), idiv(this.height, 2))
  }

  public hitTest(x: number, y: number): boolean {
    return x >= this.x && y >= this.y && x < this.x + this.screenWidth && y < this.y + this.screenHeight
  }

  public focusOn(x: number, y: number): void {
    this.scroll.set(x - idiv(this.width, 2), y - idiv(this.height, 2))
  }

  public focusOnPoint(point: PointF): void {
    this.focusOn(point.x, point.y)
  }

  public focusOnVisual(visual: Visual): void {
    this.focusOnPoint(visual.center())
  }

  public screenToCamera(x: number, y: number): PointF {
    return new PointF((x - this.x) / this.zoom + this.scroll.x, (y - this.y) / this.zoom + this.scroll.y)
  }

  public cameraToScreen(x: number, y: number): Point {
    return new Point(
      toInt((x - this.scroll.x) * this.zoom + this.x),
      toInt((y - this.scroll.y) * this.zoom + this.y),
    )
  }

  public getScreenWidth(): number {
    return this.width * this.zoom
  }

  public getScreenHeight(): number {
    return this.height * this.zoom
  }

  protected updateMatrix(): void {
    const matrix = this.matrix

    matrix[0] = +this.zoom * Camera.invW2
    matrix[5] = -this.zoom * Camera.invH2

    matrix[12] = -1 + this.x * Camera.invW2 - (this.scroll.x + this.shakeX) * matrix[0]
    matrix[13] = +1 - this.y * Camera.invH2 - (this.scroll.y + this.shakeY) * matrix[5]
  }

  public shake(magnitude: number, duration: number): void {
    this.shakeMagX = this.shakeMagY = magnitude
    this.shakeTime = this.shakeDuration = duration
  }
}
