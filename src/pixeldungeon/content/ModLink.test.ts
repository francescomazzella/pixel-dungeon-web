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

import { afterEach, describe, expect, it } from 'vitest'
import { ModError } from './Mods'
import { ModLink } from './ModLink'

const PAGE = 'https://play.example/pd/?seed=ABC'
const realFetch = ModLink.fetchFn

afterEach(() => {
  ModLink.fetchFn = realFetch
  ModLink.setPending(null)
})

const link = (mod: string): string => PAGE + '&mod=' + encodeURIComponent(mod)

describe('a mod link', () => {
  it('is an https address, or one on this site', () => {
    expect(ModLink.urlIn(PAGE)).toBeNull()
    expect(ModLink.urlIn(link('  '))).toBeNull()
    expect(ModLink.urlIn(link('https://mods.example/a.json'))!.toString()).toBe('https://mods.example/a.json')
    // This site's own: relative to the page.
    expect(ModLink.urlIn(link('mods/b.js'))!.toString()).toBe('https://play.example/pd/mods/b.js')
    expect(ModLink.urlIn('http://localhost:5173/?mod=/x.json')!.toString()).toBe(
      'http://localhost:5173/x.json',
    )
  })

  it('is refused when it is not', () => {
    for (const bad of [
      'http://mods.example/a.json',
      'javascript:alert(1)',
      'data:application/json,{}',
      'file:///a.json',
    ]) {
      expect(() => ModLink.urlIn(link(bad)), bad).toThrow(ModError)
    }
    expect(() => ModLink.urlIn(link('https://me:secret@mods.example/a.json'))).toThrow(
      /user name or password/,
    )
    expect(() => ModLink.urlIn(link('https://'))).toThrow(/not a link/)
  })

  it('leaves the address, the rest of it kept', () => {
    expect(ModLink.withoutLink(link('https://mods.example/a.json'))).toBe(PAGE)
  })

  it('is offered once', () => {
    const url = new URL('https://mods.example/a.json')
    ModLink.setPending(url)
    expect(ModLink.takePending()).toBe(url)
    expect(ModLink.takePending()).toBeNull()
  })
})

describe('fetching a linked mod', () => {
  const serve = (body: string, init: ResponseInit & { at?: string } = {}): RequestInit[] => {
    const seen: RequestInit[] = []
    ModLink.fetchFn = async (url, req) => {
      seen.push(req)
      const response = new Response(body, init)
      Object.defineProperty(response, 'url', { value: init.at ?? url })
      return response
    }
    return seen
  }

  it('sends no cookies or referrer, and runs nothing', async () => {
    const seen = serve('{"x":1}', { headers: { 'content-type': 'application/json' } })
    const got = await ModLink.fetch(new URL('https://mods.example/a.json'))
    expect(got).toMatchObject({ code: false, source: '{"x":1}' })
    expect(seen[0]).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' })
    expect(seen[0]!.signal).toBeInstanceOf(AbortSignal)
  })

  it('knows code by its name or its type, after redirects too', async () => {
    serve('export const mod = {}')
    expect((await ModLink.fetch(new URL('https://mods.example/a.mjs'))).code).toBe(true)
    serve('export const mod = {}', { headers: { 'content-type': 'text/javascript; charset=utf-8' } })
    expect((await ModLink.fetch(new URL('https://mods.example/raw/123'))).code).toBe(true)
    serve('export const mod = {}', { at: 'https://cdn.example/w.js' })
    expect((await ModLink.fetch(new URL('https://mods.example/latest'))).code).toBe(true)
    serve('{}', { headers: { 'content-type': 'text/plain' } })
    expect((await ModLink.fetch(new URL('https://mods.example/raw/456'))).code).toBe(false)
  })

  it('says why it failed', async () => {
    serve('nope', { status: 404, statusText: 'Not Found' })
    await expect(ModLink.fetch(new URL('https://mods.example/a.json'))).rejects.toThrow(
      'The mod at mods.example could not be fetched: 404 Not Found.',
    )
    ModLink.fetchFn = () => Promise.reject(new TypeError('Failed to fetch'))
    await expect(ModLink.fetch(new URL('https://mods.example/a.json'))).rejects.toThrow(/CORS/)
    ModLink.fetchFn = () => Promise.reject(new DOMException('slow', 'TimeoutError'))
    await expect(ModLink.fetch(new URL('https://mods.example/a.json'))).rejects.toThrow(/took too long/)
  })

  it('refuses a file too large to be a mod', async () => {
    serve('{}', { headers: { 'content-length': String(ModLink.MAX_CHARS + 1) } })
    await expect(ModLink.fetch(new URL('https://mods.example/a.json'))).rejects.toThrow(/too large/)
    serve('x'.repeat(ModLink.MAX_CHARS + 1))
    await expect(ModLink.fetch(new URL('https://mods.example/a.json'))).rejects.toThrow(/too large/)
  })
})
