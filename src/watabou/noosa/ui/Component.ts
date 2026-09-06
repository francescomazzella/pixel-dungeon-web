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

import { Group } from '../Group'

/**
 * A positioned, sized group. Subclasses build their contents in `createChildren`
 * and place them in `layout`, which reruns whenever the rect changes.
 *
 * Note: upstream's `width()` / `height()` accessors collide with the `width` /
 * `height` fields, so per this port's convention they become `getWidth()` /
 * `getHeight()`.
 */
export class Component extends Group {
  protected x = 0
  protected y = 0
  protected width = 0
  protected height = 0

  constructor() {
    super()
    this.createChildren()
  }

  public setPos(x: number, y: number): Component {
    this.x = x
    this.y = y
    this.layout()

    return this
  }

  public setSize(width: number, height: number): Component {
    this.width = width
    this.height = height
    this.layout()

    return this
  }

  public setRect(x: number, y: number, width: number, height: number): Component {
    this.x = x
    this.y = y
    this.width = width
    this.height = height
    this.layout()

    return this
  }

  public inside(x: number, y: number): boolean {
    return x >= this.x && y >= this.y && x < this.x + this.width && y < this.y + this.height
  }

  public fill(c: Component): void {
    this.setRect(c.x, c.y, c.width, c.height)
  }

  public left(): number {
    return this.x
  }

  public right(): number {
    return this.x + this.width
  }

  public centerX(): number {
    return this.x + this.width / 2
  }

  public top(): number {
    return this.y
  }

  public bottom(): number {
    return this.y + this.height
  }

  public centerY(): number {
    return this.y + this.height / 2
  }

  public getWidth(): number {
    return this.width
  }

  public getHeight(): number {
    return this.height
  }

  protected createChildren(): void {}

  protected layout(): void {}
}
