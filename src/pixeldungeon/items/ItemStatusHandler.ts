/*
 * Pixel Dungeon
 * Copyright (C) 2012-2015 Oleg Dolya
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

import type { NoArgType } from '@/java/lang'
import { nameOfClass } from '@/java/registry'
import type { Bundle } from '@/watabou/utils/Bundle'
import { Random } from '@/watabou/utils/Random'
import type { Item } from './Item'

/**
 * Which look each unidentified item kind wears this game: a potion's colour, a
 * scroll's rune. Assigned at random once per game, remembered in the save, and
 * revealed as the hero identifies them.
 */
export class ItemStatusHandler<T extends Item> {
  private items: NoArgType<T>[]

  private images = new Map<NoArgType<T>, number>()
  private labels = new Map<NoArgType<T>, string>()
  private knownKinds = new Set<NoArgType<T>>()

  /** Upstream has a second constructor taking a Bundle; here it is one optional argument. */
  constructor(items: NoArgType<T>[], allLabels: string[], allImages: number[], bundle?: Bundle) {
    this.items = items

    if (bundle === undefined) {
      const labelsLeft = [...allLabels]
      const imagesLeft = [...allImages]

      for (const item of items) {
        const index = Random.Int(labelsLeft.length)

        this.labels.set(item, labelsLeft[index])
        labelsLeft.splice(index, 1)

        this.images.set(item, imagesLeft[index])
        imagesLeft.splice(index, 1)
      }
    } else {
      this.restore(bundle, allLabels, allImages)
    }
  }

  private static readonly PFX_IMAGE = '_image'
  private static readonly PFX_LABEL = '_label'
  private static readonly PFX_KNOWN = '_known'

  /** Upstream keys these by `Class.toString()`, which is "class " and the name. */
  private static keyOf(cl: NoArgType<Item>): string {
    return 'class ' + (nameOfClass(cl) ?? cl.name)
  }

  public save(bundle: Bundle): void {
    for (const item of this.items) {
      const itemName = ItemStatusHandler.keyOf(item)
      bundle.put(itemName + ItemStatusHandler.PFX_IMAGE, this.images.get(item) ?? 0)
      bundle.put(itemName + ItemStatusHandler.PFX_LABEL, this.labels.get(item) ?? '')
      bundle.put(itemName + ItemStatusHandler.PFX_KNOWN, this.knownKinds.has(item))
    }
  }

  private restore(bundle: Bundle, allLabels: string[], allImages: number[]): void {
    const labelsLeft = [...allLabels]
    const imagesLeft = [...allImages]

    for (const item of this.items) {
      const itemName = ItemStatusHandler.keyOf(item)

      if (bundle.contains(itemName + ItemStatusHandler.PFX_LABEL)) {
        const label = bundle.getString(itemName + ItemStatusHandler.PFX_LABEL)
        this.labels.set(item, label)
        const labelIndex = labelsLeft.indexOf(label)
        if (labelIndex !== -1) {
          labelsLeft.splice(labelIndex, 1)
        }

        const image = bundle.getInt(itemName + ItemStatusHandler.PFX_IMAGE)
        this.images.set(item, image)
        const imageIndex = imagesLeft.indexOf(image)
        if (imageIndex !== -1) {
          imagesLeft.splice(imageIndex, 1)
        }

        if (bundle.getBoolean(itemName + ItemStatusHandler.PFX_KNOWN)) {
          this.knownKinds.add(item)
        }
      } else {
        const index = Random.Int(labelsLeft.length)

        this.labels.set(item, labelsLeft[index])
        labelsLeft.splice(index, 1)

        this.images.set(item, imagesLeft[index])
        imagesLeft.splice(index, 1)
      }
    }
  }

  public image(item: T): number {
    return this.images.get(item.constructor as NoArgType<T>) ?? 0
  }

  public label(item: T): string {
    return this.labels.get(item.constructor as NoArgType<T>) ?? ''
  }

  public isKnown(item: T): boolean {
    return this.knownKinds.has(item.constructor as NoArgType<T>)
  }

  /** Identifying all but one identifies the last by elimination. */
  public know(item: T): void {
    this.knownKinds.add(item.constructor as NoArgType<T>)

    if (this.knownKinds.size === this.items.length - 1) {
      for (const kind of this.items) {
        if (!this.knownKinds.has(kind)) {
          this.knownKinds.add(kind)
          break
        }
      }
    }
  }

  public known(): Set<NoArgType<T>> {
    return this.knownKinds
  }

  public unknown(): Set<NoArgType<T>> {
    const result = new Set<NoArgType<T>>()
    for (const kind of this.items) {
      if (!this.knownKinds.has(kind)) {
        result.add(kind)
      }
    }
    return result
  }
}
