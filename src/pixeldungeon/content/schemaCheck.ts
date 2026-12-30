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

/**
 * Checks a value against a JSON schema, for the part of the language
 * mod.schema.json uses (`$ref`, `type`, `enum`, `const`, `properties`,
 * `required`, `additionalProperties`, `items`, `minItems`, `maxItems`,
 * `anyOf`). Returns the first problem, in words, or null. A misspelt key is
 * told apart from an unknown one by the key it was likely meant to be.
 * Web addition (PORTING.md, "Mod-author tools").
 */

export interface Schema {
  readonly $ref?: string
  readonly type?: string | readonly string[]
  readonly enum?: readonly unknown[]
  readonly const?: unknown
  readonly properties?: Readonly<Record<string, Schema>>
  readonly required?: readonly string[]
  readonly additionalProperties?: boolean | Schema
  readonly items?: Schema | readonly Schema[]
  readonly minItems?: number
  readonly maxItems?: number
  readonly anyOf?: readonly Schema[]
  readonly definitions?: Readonly<Record<string, Schema>>
}

export function schemaProblem(value: unknown, root: Schema): string | null {
  return walk(value, root, root, '')
}

function walk(value: unknown, s: Schema, root: Schema, at: string): string | null {
  if (s.$ref !== undefined) {
    const name = s.$ref.replace('#/definitions/', '')
    const target = root.definitions?.[name]
    if (target === undefined) {
      throw new Error(`schema: no definition "${name}"`)
    }
    return walk(value, target, root, at)
  }
  const where = at === '' ? 'the mod' : at
  if (s.anyOf !== undefined) {
    const problems = s.anyOf.map((option) => walk(value, option, root, at))
    if (problems.includes(null)) {
      return null
    }
    // The option that got furthest says best what is wrong.
    return problems.sort((a, b) => depth(b!) - depth(a!))[0]!
  }
  if (s.const !== undefined && value !== s.const) {
    return `${where} must be ${JSON.stringify(s.const)}`
  }
  if (s.enum !== undefined && !s.enum.includes(value)) {
    return `${where} must be one of ${s.enum.map((e) => JSON.stringify(e)).join(', ')}`
  }
  if (s.type !== undefined) {
    const types = typeof s.type === 'string' ? [s.type] : s.type
    if (!types.some((t) => isType(value, t))) {
      return `${where} must be ${types.map(article).join(' or ')}`
    }
  }
  if (Array.isArray(value)) {
    if (s.minItems !== undefined && value.length < s.minItems) {
      return `${where} needs at least ${s.minItems} entries`
    }
    if (s.maxItems !== undefined && value.length > s.maxItems) {
      return `${where} takes at most ${s.maxItems} entries`
    }
    if (s.items !== undefined) {
      for (let i = 0; i < value.length; i++) {
        const item = Array.isArray(s.items) ? (s.items as readonly Schema[])[i] : (s.items as Schema)
        if (item !== undefined) {
          const p = walk(value[i], item, root, `${where}[${i}]`)
          if (p !== null) {
            return p
          }
        }
      }
    }
    return null
  }
  if (
    typeof value === 'object' &&
    value !== null &&
    (s.properties !== undefined || s.additionalProperties !== undefined)
  ) {
    const obj = value as Record<string, unknown>
    const props = s.properties ?? {}
    for (const key of s.required ?? []) {
      if (obj[key] === undefined) {
        return `${where} needs "${key}"`
      }
    }
    for (const [key, v] of Object.entries(obj)) {
      const path = at === '' ? key : `${at}.${key}`
      const own = props[key]
      if (own !== undefined) {
        const p = walk(v, own, root, path)
        if (p !== null) {
          return p
        }
      } else if (s.additionalProperties === false) {
        const near = nearest(key, Object.keys(props))
        return `${where} has no "${key}"` + (near === null ? '' : ` (did you mean "${near}"?)`)
      } else if (typeof s.additionalProperties === 'object') {
        const p = walk(v, s.additionalProperties, root, path)
        if (p !== null) {
          return p
        }
      }
    }
  }
  return null
}

function depth(problem: string): number {
  return problem.split(/[.[]/).length
}

function isType(value: unknown, type: string): boolean {
  switch (type) {
    case 'array':
      return Array.isArray(value)
    case 'object':
      return typeof value === 'object' && value !== null && !Array.isArray(value)
    case 'integer':
      return Number.isInteger(value)
    case 'null':
      return value === null
    default:
      return typeof value === type
  }
}

function article(type: string): string {
  return (
    { array: 'a list', object: 'an object', integer: 'a whole number', null: 'null' }[type] ?? `a ${type}`
  )
}

/** The key `key` most likely meant, if one is near enough. */
function nearest(key: string, keys: readonly string[]): string | null {
  let best: string | null = null
  let bestDistance = Math.max(2, Math.floor(key.length / 3)) + 1
  for (const k of keys) {
    const d = distance(key.toLowerCase(), k.toLowerCase())
    if (d < bestDistance) {
      best = k
      bestDistance = d
    }
  }
  return best
}

function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    row = next
  }
  return row[b.length]!
}
