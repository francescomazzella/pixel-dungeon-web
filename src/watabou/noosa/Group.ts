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

import { toInt, type NoArgType } from '@/java/lang'
import { Gizmo } from './Gizmo'

/**
 * A list of gizmos. Removed members are usually replaced with `null` rather than
 * spliced out (`erase`), so that `recycle` can reuse the slot — which is why
 * every loop here has to null-check.
 */
export class Group extends Gizmo {
  protected members: (Gizmo | null)[]

  // Accessing it is a little faster,
  // than calling memebers.getSize()
  public length: number

  constructor() {
    super()
    this.members = []
    this.length = 0
  }

  /** The members as they stand, to look through (WindowFocus). Web addition. */
  public children(): readonly (Gizmo | null)[] {
    return this.members.slice(0, this.length)
  }

  public override destroy(): void {
    for (let i = 0; i < this.length; i++) {
      const g = this.members[i]
      if (g !== null) {
        g.destroy()
      }
    }

    this.members.length = 0
    this.length = 0
  }

  public override update(): void {
    for (let i = 0; i < this.length; i++) {
      const g = this.members[i]
      if (g !== null && g !== undefined && g.exists && g.active) {
        g.update()
      }
    }
  }

  public override draw(): void {
    for (let i = 0; i < this.length; i++) {
      const g = this.members[i]
      if (g !== null && g !== undefined && g.exists && g.visible) {
        g.draw()
      }
    }
  }

  public override kill(): void {
    // A killed group keeps all its members,
    // but they get killed too
    for (let i = 0; i < this.length; i++) {
      const g = this.members[i]
      if (g !== null && g !== undefined && g.exists) {
        g.kill()
      }
    }

    super.kill()
  }

  public indexOf(g: Gizmo): number {
    return this.members.indexOf(g)
  }

  public add(g: Gizmo): Gizmo {
    if (g.parent === this) {
      return g
    }

    if (g.parent !== null) {
      g.parent.remove(g)
    }

    // Trying to find an empty space for a new member
    for (let i = 0; i < this.length; i++) {
      if (this.members[i] === null) {
        this.members[i] = g
        g.parent = this
        return g
      }
    }

    this.members.push(g)
    g.parent = this
    this.length++
    return g
  }

  public addToBack(g: Gizmo): Gizmo {
    if (g.parent === this) {
      this.sendToBack(g)
      return g
    }

    if (g.parent !== null) {
      g.parent.remove(g)
    }

    // Upstream indexes members.get( 0 ) unguarded, which throws on an empty
    // group; falling through to the insert path is the behaviour it intends.
    if (this.length > 0 && this.members[0] === null) {
      this.members[0] = g
      g.parent = this
      return g
    }

    this.members.unshift(g)
    g.parent = this
    this.length++
    return g
  }

  public recycle(c: NoArgType<Gizmo> | null): Gizmo | null {
    const g = this.getFirstAvailable(c)
    if (g !== null) {
      return g
    } else if (c === null) {
      return null
    } else {
      return this.add(new c())
    }
  }

  // Fast removal - replacing with null
  public erase(g: Gizmo): Gizmo | null {
    const index = this.members.indexOf(g)
    if (index !== -1) {
      this.members[index] = null
      g.parent = null
      return g
    } else {
      return null
    }
  }

  // Real removal
  public remove(g: Gizmo): Gizmo | null {
    const index = this.members.indexOf(g)
    if (index !== -1) {
      this.members.splice(index, 1)
      this.length--
      g.parent = null
      return g
    } else {
      return null
    }
  }

  public replace(oldOne: Gizmo, newOne: Gizmo): Gizmo | null {
    const index = this.members.indexOf(oldOne)
    if (index !== -1) {
      this.members[index] = newOne
      newOne.parent = this
      oldOne.parent = null
      return newOne
    } else {
      return null
    }
  }

  public getFirstAvailable(c: NoArgType<Gizmo> | null): Gizmo | null {
    for (let i = 0; i < this.length; i++) {
      const g = this.members[i]
      if (g !== null && g !== undefined && !g.exists && (c === null || g.constructor === c)) {
        return g
      }
    }

    return null
  }

  public countLiving(): number {
    let count = 0

    for (let i = 0; i < this.length; i++) {
      const g = this.members[i]
      if (g !== null && g !== undefined && g.exists && g.alive) {
        count++
      }
    }

    return count
  }

  public countDead(): number {
    let count = 0

    for (let i = 0; i < this.length; i++) {
      const g = this.members[i]
      if (g !== null && g !== undefined && !g.alive) {
        count++
      }
    }

    return count
  }

  public random(): Gizmo | null {
    if (this.length > 0) {
      return this.members[toInt(Math.random() * this.length)]
    } else {
      return null
    }
  }

  public clear(): void {
    for (let i = 0; i < this.length; i++) {
      const g = this.members[i]
      if (g !== null && g !== undefined) {
        g.parent = null
      }
    }
    this.members.length = 0
    this.length = 0
  }

  public bringToFront(g: Gizmo): Gizmo | null {
    const index = this.members.indexOf(g)
    if (index !== -1) {
      this.members.splice(index, 1)
      this.members.push(g)
      return g
    } else {
      return null
    }
  }

  public sendToBack(g: Gizmo): Gizmo | null {
    const index = this.members.indexOf(g)
    if (index !== -1) {
      this.members.splice(index, 1)
      this.members.unshift(g)
      return g
    } else {
      return null
    }
  }
}
