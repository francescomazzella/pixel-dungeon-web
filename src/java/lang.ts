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

/**
 * Shims for Java language semantics that TypeScript does not share.
 *
 * These have no counterpart in the upstream Java sources; they exist so that
 * the ported files can stay line-for-line comparable with the originals
 * instead of open-coding the same corrections everywhere.
 */

/** Java's `Integer.MAX_VALUE`. Used as the "unreachable" marker in PathFinder. */
export const INT_MAX = 2147483647

/** Java's `Integer.MIN_VALUE`. */
export const INT_MIN = -2147483648

/**
 * Java's `(int)` cast on a floating-point value: truncation *toward zero*.
 *
 * Not the same as `Math.floor` for negatives — `(int)-1.5` is `-1` in Java but
 * `Math.floor(-1.5)` is `-2`. Pixel Dungeon casts negative deltas in several
 * places (camera offsets, `PointF.floor`, damage scaling), so the distinction
 * matters.
 */
export function toInt(value: number): number {
  return Math.trunc(value)
}

/**
 * Java's `/` between two `int`s: divide, then truncate toward zero.
 *
 * This is the single most common porting hazard in the codebase — expressions
 * like `pos / WIDTH`, `HP / 2` and `(a + b) / 2` are integer division in Java
 * but produce fractions in JS.
 */
export function idiv(a: number, b: number): number {
  return Math.trunc(a / b)
}

/**
 * Java's `%` between two `int`s. JS `%` already matches Java's sign behaviour
 * (result takes the sign of the dividend), so this is just a truncating wrapper
 * for cases where the operands may be fractional.
 */
export function imod(a: number, b: number): number {
  return Math.trunc(a) % Math.trunc(b)
}

/** Coerce to Java `int` range with wrapping, for hash-like arithmetic. */
export function int32(value: number): number {
  return value | 0
}

/**
 * The subset of `String.format(Locale.ENGLISH, ...)` that Pixel Dungeon uses.
 *
 * A survey of the upstream sources turns up only `%s`, `%d`, `%+d` and `%%`;
 * width/precision flags are accepted for safety but the game never relies on
 * them.
 */
export function format(fmt: string, ...args: unknown[]): string {
  let i = 0
  return fmt.replace(
    /%(\d+\$)?([-+ 0#]*)(\d+)?(?:\.(\d+))?([sdfx%])/g,
    (
      _match,
      argIndex: string | undefined,
      flags: string,
      width: string | undefined,
      precision: string | undefined,
      conv: string,
    ) => {
      if (conv === '%') {
        return '%'
      }

      const arg = argIndex ? args[parseInt(argIndex, 10) - 1] : args[i++]
      let out: string

      switch (conv) {
        case 'd': {
          const n = Math.trunc(Number(arg))
          out = Math.abs(n).toString(10)
          if (n < 0) {
            out = '-' + out
          } else if (flags.includes('+')) {
            out = '+' + out
          } else if (flags.includes(' ')) {
            out = ' ' + out
          }
          break
        }
        case 'f': {
          const n = Number(arg)
          out = n.toFixed(precision === undefined ? 6 : parseInt(precision, 10))
          if (n >= 0 && flags.includes('+')) {
            out = '+' + out
          }
          break
        }
        case 'x': {
          out = (Math.trunc(Number(arg)) >>> 0).toString(16)
          break
        }
        default: {
          out = arg === null || arg === undefined ? String(arg) : String(arg)
          if (precision !== undefined) {
            out = out.substring(0, parseInt(precision, 10))
          }
          break
        }
      }

      if (width !== undefined) {
        const w = parseInt(width, 10)
        if (out.length < w) {
          const pad = flags.includes('0') && !flags.includes('-') && conv !== 's' ? '0' : ' '
          out = flags.includes('-') ? out.padEnd(w, ' ') : out.padStart(w, pad)
        }
      }

      return out
    },
  )
}

/**
 * A class object, the TypeScript stand-in for Java's `Class<T>`.
 *
 * Pixel Dungeon passes classes around constantly — `Buff.affect( hero, Burning.class )`,
 * `Generator.Category.classes`, `hero.belongings.getItem( Gold.class )` — and
 * relies on `newInstance()` to build them. TS constructor values fill the same
 * role, and `instanceof` covers `Class.isInstance`.
 */
/**
 * A `Class<T>` value that may be abstract — good for `instanceof` and as a map
 * key, but not for `newInstance()`. Java's `Class<? extends T>` does not
 * distinguish the two; TypeScript's `new` signature does.
 */
export type AbstractType<T = unknown> = abstract new (...args: never[]) => T

export interface Type<T = unknown> {
  new (...args: never[]): T
  readonly prototype: T
}

/** A `Type` that is guaranteed to be constructible with no arguments. */
export interface NoArgType<T = unknown> {
  new (): T
  readonly prototype: T
}
