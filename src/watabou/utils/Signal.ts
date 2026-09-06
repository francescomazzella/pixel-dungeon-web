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

export interface Listener<T> {
  onSignal(t: T): void
}

export class Signal<T> {
  private listeners: Listener<T>[] = []

  private canceled = false

  private readonly stackMode: boolean

  constructor(stackMode = false) {
    this.stackMode = stackMode
  }

  public add(listener: Listener<T>): void {
    if (!this.listeners.includes(listener)) {
      if (this.stackMode) {
        this.listeners.unshift(listener)
      } else {
        this.listeners.push(listener)
      }
    }
  }

  public remove(listener: Listener<T>): void {
    const index = this.listeners.indexOf(listener)
    if (index >= 0) {
      this.listeners.splice(index, 1)
    }
  }

  public removeAll(): void {
    this.listeners.length = 0
  }

  public replace(listener: Listener<T>): void {
    this.removeAll()
    this.add(listener)
  }

  public numListeners(): number {
    return this.listeners.length
  }

  public dispatch(t: T): void {
    // Snapshot first: listeners routinely add or remove themselves mid-dispatch.
    const list = [...this.listeners]

    this.canceled = false
    for (let i = 0; i < list.length; i++) {
      const listener = list[i]

      if (this.listeners.includes(listener)) {
        listener.onSignal(t)
        if (this.canceled) {
          return
        }
      }
    }
  }

  public cancel(): void {
    this.canceled = true
  }
}
