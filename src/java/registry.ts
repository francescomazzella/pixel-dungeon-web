/*
 * Pixel Dungeon Web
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

import type { NoArgType } from './lang'

/**
 * Stands in for the two pieces of Java reflection that `Bundle` depends on:
 * `object.getClass().getName()` when saving, and `Class.forName( name ).newInstance()`
 * when loading.
 *
 * JavaScript has no classpath to search, so every persisted class registers
 * itself under its original Java fully-qualified name. Keeping the *original*
 * names — rather than inventing new ones — means save files written by the
 * Android game load in this port and vice versa.
 *
 * Registration lives at the foot of each ported class's module. Because a module
 * that nobody imports is never evaluated, `src/pixeldungeon/registry.ts` imports
 * every one of them for side effects; that barrel is this port's classpath.
 */

const byName = new Map<string, NoArgType>()
const byCtor = new Map<NoArgType, string>()

/**
 * Register a class under its upstream Java fully-qualified name, e.g.
 * `com.watabou.pixeldungeon.items.weapon.melee.Sword`.
 */
export function registerClass<T extends object>(name: string, ctor: NoArgType<T>): void {
  const existing = byName.get(name)
  if (existing !== undefined && existing !== (ctor as NoArgType)) {
    throw new Error(`Duplicate class registration for "${name}"`)
  }
  byName.set(name, ctor as NoArgType)
  byCtor.set(ctor as NoArgType, name)
}

/** Java's `Class.forName`. Returns undefined for names this build does not know. */
export function forName(name: string): NoArgType | undefined {
  return byName.get(name)
}

/** Java's `object.getClass().getName()`, for anything registered above. */
export function classNameOf(obj: object): string | undefined {
  return byCtor.get(obj.constructor as NoArgType)
}

/** Java's `Class.getName()` for a class object. */
export function nameOfClass(ctor: NoArgType): string | undefined {
  return byCtor.get(ctor)
}

/** Every registered name, for diagnostics and save-compatibility tests. */
export function registeredNames(): string[] {
  return [...byName.keys()].sort()
}
