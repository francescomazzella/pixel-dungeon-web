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
import { classNameOf, forName, nameOfClass } from '@/java/registry'

/** `com.watabou.utils.Bundlable` */
export interface Bundlable {
  restoreFromBundle(bundle: Bundle): void
  storeInBundle(bundle: Bundle): void
}

function isBundlable(value: unknown): value is Bundlable {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Bundlable).storeInBundle === 'function' &&
    typeof (value as Bundlable).restoreFromBundle === 'function'
  )
}

type Json = Record<string, unknown>

/**
 * Pixel Dungeon's save format: a JSON tree in which every polymorphic object
 * carries a `__className` field naming its Java class.
 *
 * Upstream resolves that name with `Class.forName(...).newInstance()`. There is
 * no such lookup in JavaScript, so `@/java/registry` holds an explicit name ->
 * constructor table and the ported classes register themselves under their
 * original Java names. Keeping the original names is what lets a save written by
 * the Android game load here unchanged.
 *
 * The getters mirror org.json's `opt*` family, including its defaults: a missing
 * int reads as 0, a missing string as "", and — deliberately — a missing float
 * as NaN, exactly as `optDouble` behaves upstream.
 */
export class Bundle {
  private static readonly CLASS_NAME = '__className'

  private static readonly aliases = new Map<string, string>()

  private readonly data: Json | null

  constructor(data: Json | null = {}) {
    this.data = data
  }

  public toString(): string {
    return JSON.stringify(this.data)
  }

  public isNull(): boolean {
    return this.data === null
  }

  public fields(): string[] {
    return this.data === null ? [] : Object.keys(this.data)
  }

  public contains(key: string): boolean {
    return this.data !== null && this.data[key] !== undefined && this.data[key] !== null
  }

  public getBoolean(key: string): boolean {
    const value = this.data?.[key]
    if (typeof value === 'boolean') {
      return value
    }
    if (typeof value === 'string') {
      return value.toLowerCase() === 'true'
    }
    return false
  }

  public getInt(key: string): number {
    const value = this.data?.[key]
    if (typeof value === 'number') {
      return toInt(value)
    }
    if (typeof value === 'string') {
      const parsed = Number(value)
      return Number.isNaN(parsed) ? 0 : toInt(parsed)
    }
    return 0
  }

  /** Mirrors `(float)optDouble( key )`: absent keys read back as NaN. */
  public getFloat(key: string): number {
    const value = this.data?.[key]
    if (typeof value === 'number') {
      return value
    }
    if (typeof value === 'string') {
      return Number(value)
    }
    return NaN
  }

  public getString(key: string): string {
    const value = this.data?.[key]
    if (value === undefined || value === null) {
      return ''
    }
    return typeof value === 'string' ? value : String(value)
  }

  public getBundle(key: string): Bundle {
    const value = this.data?.[key]
    return new Bundle(
      typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Json) : null,
    )
  }

  private instantiate(): Bundlable | null {
    let clName = this.getString(Bundle.CLASS_NAME)
    const alias = Bundle.aliases.get(clName)
    if (alias !== undefined) {
      clName = alias
    }

    const cl = forName(clName)
    if (cl === undefined) {
      // Upstream swallows the reflection failure and returns null; unknown
      // classes in a save simply vanish rather than aborting the load.
      return null
    }

    try {
      const object = new cl() as Bundlable
      object.restoreFromBundle(this)
      return object
    } catch {
      return null
    }
  }

  public get(key: string): Bundlable | null {
    return this.getBundle(key).instantiate()
  }

  /**
   * Java's `Enum.valueOf`, defaulting to the first constant.
   *
   * Enums are ported as string-literal unions, so `values` is the ordered list
   * of names and `values[0]` stands in for `getEnumConstants()[0]`.
   */
  public getEnum<E extends string>(key: string, values: readonly E[]): E {
    const name = this.data?.[key]
    if (typeof name === 'string' && (values as readonly string[]).includes(name)) {
      return name as E
    }
    return values[0]
  }

  public getIntArray(key: string): number[] | null {
    const value = this.data?.[key]
    return Array.isArray(value) ? value.map((v) => toInt(Number(v))) : null
  }

  public getBooleanArray(key: string): boolean[] | null {
    const value = this.data?.[key]
    return Array.isArray(value) ? value.map((v) => v === true || v === 'true') : null
  }

  public getStringArray(key: string): string[] | null {
    const value = this.data?.[key]
    return Array.isArray(value) ? value.map((v) => String(v)) : null
  }

  public getCollection(key: string): Bundlable[] {
    const list: Bundlable[] = []

    const value = this.data?.[key]
    if (Array.isArray(value)) {
      for (const entry of value) {
        if (typeof entry === 'object' && entry !== null) {
          const object = new Bundle(entry as Json).instantiate()
          if (object !== null) {
            list.push(object)
          }
        }
      }
    }

    return list
  }

  /**
   * Java overloads `put` eleven ways; TypeScript resolves the same call sites by
   * inspecting the value, so ported code can keep writing `bundle.put( KEY, v )`.
   */
  public put(key: string, value: boolean | number | string | Bundle | Bundlable | null | undefined): void
  public put(key: string, value: readonly number[] | readonly boolean[] | readonly string[]): void
  public put(key: string, value: Iterable<Bundlable>): void
  public put(key: string, value: unknown): void {
    if (this.data === null) {
      return
    }

    if (value === null || value === undefined) {
      // Upstream's put( String, Bundlable ) and put( String, Enum ) both no-op
      // on null, and the primitive overloads cannot receive one.
      return
    }

    if (typeof value === 'boolean' || typeof value === 'string') {
      this.data[key] = value
      return
    }

    if (typeof value === 'number') {
      this.data[key] = value
      return
    }

    if (value instanceof Bundle) {
      this.data[key] = value.data
      return
    }

    if (Array.isArray(value)) {
      this.data[key] = value.map((entry) => (isBundlable(entry) ? Bundle.wrap(entry).data : entry))
      return
    }

    if (isBundlable(value)) {
      this.data[key] = Bundle.wrap(value).data
      return
    }

    if (typeof (value as Iterable<Bundlable>)[Symbol.iterator] === 'function') {
      const array: unknown[] = []
      for (const object of value as Iterable<Bundlable>) {
        array.push(Bundle.wrap(object).data)
      }
      this.data[key] = array
      return
    }

    throw new Error(`Bundle.put: unsupported value for key "${key}"`)
  }

  /** Serialise one Bundlable into a fresh bundle tagged with its class name. */
  private static wrap(object: Bundlable): Bundle {
    const bundle = new Bundle()
    const name = classNameOf(object)
    if (name === undefined) {
      throw new Error(
        `Cannot bundle ${object.constructor.name}: not registered. ` +
          `Add a registerClass(...) call to its module and import it from src/pixeldungeon/registry.ts.`,
      )
    }
    bundle.put(Bundle.CLASS_NAME, name)
    object.storeInBundle(bundle)
    return bundle
  }

  public static read(source: string | Uint8Array): Bundle | null {
    try {
      const text = typeof source === 'string' ? source : new TextDecoder().decode(source)
      const json: unknown = JSON.parse(text)
      if (typeof json !== 'object' || json === null || Array.isArray(json)) {
        return null
      }
      return new Bundle(json as Json)
    } catch {
      return null
    }
  }

  public static write(bundle: Bundle): string {
    return bundle.toString()
  }

  public static addAlias(cl: NoArgType, alias: string): void {
    const name = nameOfClass(cl)
    if (name === undefined) {
      throw new Error(`Bundle.addAlias: target class for "${alias}" is not registered`)
    }
    Bundle.aliases.set(alias, name)
  }

  /** Registry-name form of `addAlias`, for classes named directly. */
  public static addAliasFor(className: string, alias: string): void {
    Bundle.aliases.set(alias, className)
  }
}
