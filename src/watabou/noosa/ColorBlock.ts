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

import { TextureCache } from '@/watabou/gltextures/TextureCache'
import { Image } from './Image'
import type { Resizable } from './Resizable'

/** A solid rectangle of one colour, sized by scaling a 1x1 texture. */
export class ColorBlock extends Image implements Resizable {
  constructor(width: number, height: number, color: number) {
    super(TextureCache.createSolid(color))
    this.scale.set(width, height)
    this.origin.set(0, 0)
  }

  public size(width: number, height: number): void {
    this.scale.set(width, height)
  }

  public override getWidth(): number {
    return this.scale.x
  }

  public override getHeight(): number {
    return this.scale.y
  }
}
