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

/**
 * Upstream extends `android.util.SparseArray`, which is an int-keyed map that
 * keeps its keys sorted ascending — `valueAt(i)` and `keyAt(i)` walk them in
 * that order. The game leans on the ordering when it bundles level heaps and
 * plants, so this port sorts rather than relying on Map insertion order.
 */
export class SparseArray<T> {
  private readonly map = new Map<number, T>()
  private sortedKeys: number[] | null = null

  public get(key: number): T | null {
    const value = this.map.get(key)
    return value === undefined ? null : value
  }

  public getOr(key: number, valueIfKeyNotFound: T): T {
    const value = this.map.get(key)
    return value === undefined ? valueIfKeyNotFound : value
  }

  public put(key: number, value: T): void {
    if (!this.map.has(key)) {
      this.sortedKeys = null
    }
    this.map.set(key, value)
  }

  public delete(key: number): void {
    if (this.map.delete(key)) {
      this.sortedKeys = null
    }
  }

  /** Alias kept because upstream calls both `delete` and `remove`. */
  public remove(key: number): void {
    this.delete(key)
  }

  public clear(): void {
    this.map.clear()
    this.sortedKeys = null
  }

  public size(): number {
    return this.map.size
  }

  public keyAt(index: number): number {
    return this.keys()[index]
  }

  public valueAt(index: number): T {
    return this.map.get(this.keys()[index]) as T
  }

  public indexOfValue(value: T): number {
    const keys = this.keys()
    for (let i = 0; i < keys.length; i++) {
      if (this.map.get(keys[i]) === value) {
        return i
      }
    }
    return -1
  }

  public keyArray(): number[] {
    return [...this.keys()]
  }

  public values(): T[] {
    return this.keys().map((key) => this.map.get(key) as T)
  }

  public [Symbol.iterator](): IterableIterator<T> {
    return this.values()[Symbol.iterator]()
  }

  private keys(): number[] {
    if (this.sortedKeys === null) {
      this.sortedKeys = [...this.map.keys()].sort((a, b) => a - b)
    }
    return this.sortedKeys
  }
}
