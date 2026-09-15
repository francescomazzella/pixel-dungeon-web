/*
 * Pixel Dungeon Web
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

import { describe, expect, it } from 'vitest'
import { Button } from './Button'
import { Component } from './Component'

/**
 * Component's constructor calls createChildren() before a subclass's field
 * initializers run, so a field with an initializer silently loses whatever
 * createChildren() put in it.
 */
describe('fields assigned in createChildren', () => {
  it('survive construction in Button', () => {
    const button = new Button() as unknown as { hotArea: unknown }
    expect(button.hotArea).not.toBeNull()
    expect(button.hotArea).toBeDefined()
  })

  it('survive in a subclass that declares them without an initializer', () => {
    class Labelled extends Component {
      public child!: Component

      protected override createChildren(): void {
        this.child = new Component()
        this.add(this.child)
      }
    }

    expect(new Labelled().child).toBeInstanceOf(Component)
  })

  it('see an initialized field as undefined, not its Java default', () => {
    // Java zero-fills fields before any constructor runs, so upstream code may
    // read `int lastTier = 0` inside createChildren() and get 0. Here it is
    // undefined until the subclass's initializers run after super().
    let seen: unknown = 'not read'

    class Tiered extends Component {
      private lastTier = 0

      protected override createChildren(): void {
        seen = this.lastTier
      }

      public tier(): number {
        return this.lastTier
      }
    }

    const tiered = new Tiered()
    expect(seen).toBeUndefined()
    expect(tiered.tier()).toBe(0)
  })
})
