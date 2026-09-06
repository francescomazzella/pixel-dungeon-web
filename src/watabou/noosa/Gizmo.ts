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

import type { Camera } from './Camera'
import type { Group } from './Group'

/**
 * Base class for everything in the scene graph.
 *
 * Note: upstream has both a `camera` field and a `camera()` method. TypeScript
 * cannot carry both under one name, so throughout this port the field keeps the
 * bare name and the accessor becomes `getCamera()`.
 */
export class Gizmo {
  public exists: boolean
  public alive: boolean
  public active: boolean
  public visible: boolean

  public parent: Group | null = null

  public camera: Camera | null = null

  constructor() {
    this.exists = true
    this.alive = true
    this.active = true
    this.visible = true
  }

  public destroy(): void {
    this.parent = null
  }

  public update(): void {}

  public draw(): void {}

  public kill(): void {
    this.alive = false
    this.exists = false
  }

  // Not exactly opposite to "kill" method
  public revive(): void {
    this.alive = true
    this.exists = true
  }

  /** Upstream `camera()`; renamed to avoid colliding with the `camera` field. */
  public getCamera(): Camera | null {
    if (this.camera !== null) {
      return this.camera
    } else if (this.parent !== null) {
      return this.parent.getCamera()
    } else {
      return null
    }
  }

  public isVisible(): boolean {
    if (this.parent === null) {
      return this.visible
    } else {
      return this.visible && this.parent.isVisible()
    }
  }

  public isActive(): boolean {
    if (this.parent === null) {
      return this.active
    } else {
      return this.active && this.parent.isActive()
    }
  }

  public killAndErase(): void {
    this.kill()
    if (this.parent !== null) {
      this.parent.erase(this)
    }
  }

  /**
   * Upstream `remove()`, which detaches this gizmo from its parent. Renamed
   * because `Group` overloads the name with `remove( Gizmo )`, and TypeScript
   * cannot carry both signatures through an override.
   */
  public removeSelf(): void {
    if (this.parent !== null) {
      this.parent.remove(this)
    }
  }
}
