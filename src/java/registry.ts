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

/**
 * Names `ctor` `name` even if another class had the name: for a mod reloaded
 * while the game runs (dev only). Things made from the old class still save
 * under the name, and load as the new one.
 */
export function replaceClass<T extends object>(name: string, ctor: NoArgType<T>): void {
  byName.set(name, ctor as NoArgType)
  byCtor.set(ctor as NoArgType, name)
}

/**
 * Register a class that is written to a save but can never be read back.
 *
 * Upstream these are *non-static* inner classes -- `Ring.RingBuff` and its
 * subclasses, `Wand.Charger`. Java writes them out under their usual
 * `Outer$Inner` name, but `Class.forName( name ).newInstance()` cannot build
 * one without an enclosing instance, so upstream's loader drops them and the
 * ring or wand rebuilds its buff when it is equipped.
 *
 * `registerClass` would be wrong here: it would make the buff restorable, and
 * the save would then carry a second copy alongside the one the ring attaches.
 * Leaving them out altogether is wrong too -- `Bundle` would refuse to write
 * the hero at all, which is what stopped a rogue (who starts wearing a Ring of
 * Shadows) from ever saving.
 */
export function registerInnerClass(name: string, ctor: abstract new (...args: never) => object): void {
  // Deliberately typed loosely: these take an enclosing instance, so they are
  // not NoArgType -- which is exactly why they cannot be restored.
  const key = ctor as unknown as NoArgType
  const existing = byCtor.get(key)
  if (existing !== undefined && existing !== name) {
    throw new Error(`Duplicate class registration for "${name}"`)
  }
  // byCtor only: naming it on the way out, unbuildable on the way back in.
  byCtor.set(key, name)
}

/** Java's `Class.forName`. Returns undefined for names this build does not know. */
const types = new Map<string, abstract new (...args: never) => unknown>()

/**
 * Names a class that is never built from a save -- an abstract parent such as
 * `Weapon` -- so content data can name it too (a loot category's parent).
 * Web addition (PORTING.md, "Divergences").
 */
export function registerType(name: string, ctor: abstract new (...args: never) => object): void {
  types.set(name, ctor)
}

/** A class content data names: a registered one, or a registered type. */
export function typeForName(name: string): (abstract new (...args: never) => unknown) | undefined {
  return byName.get(name) ?? types.get(name)
}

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

/** How many classes and types are registered: grows as modules load. */
export function registrySize(): number {
  return byName.size + types.size
}

/** Every registered name, for diagnostics and save-compatibility tests. */
export function registeredNames(): string[] {
  return [...byName.keys()].sort()
}
