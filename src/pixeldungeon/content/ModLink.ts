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

import { ModError } from './Mods'

/** A mod fetched from a link: its source, and whether it is code. */
export interface LinkedMod {
  readonly url: URL
  readonly code: boolean
  readonly source: string
}

/**
 * Mods from a link: a page opened with `?mod=https://...` offers to install
 * the mod there. Web addition (PORTING.md and MODDING.md, "Mods from a
 * link").
 *
 * Nothing installs, and no code runs, unless the player says so: a data mod
 * is shown by name and host first, a code mod gets the code warning. The
 * link leaves the address at once, so a reload does not ask again. The fetch
 * sends no cookies and no referrer, gives up after a while, and refuses a
 * file too large to be a mod; the link must be https (or this site's own).
 */
export class ModLink {
  /** Larger than any mod should be: the game's own content is under 1 MB. */
  public static readonly MAX_CHARS = 4 * 1024 * 1024
  public static readonly TIMEOUT_MS = 20_000

  /** The fetch used; a test's stand-in. */
  public static fetchFn: (url: string, init: RequestInit) => Promise<Response> = (url, init) =>
    fetch(url, init)

  private static pending: URL | ModError | null = null

  /**
   * The mod an address links (`?mod=`), resolved against it; null if none.
   * Throws a ModError for a link the game will not follow.
   */
  public static urlIn(href: string): URL | null {
    const page = new URL(href)
    const raw = page.searchParams.get('mod')
    if (raw === null || raw.trim() === '') {
      return null
    }
    let url: URL
    try {
      url = new URL(raw.trim(), page)
    } catch {
      throw new ModError(`"${raw}" is not a link to a mod.`)
    }
    if (url.protocol !== 'https:' && url.origin !== page.origin) {
      throw new ModError(`A mod link must start with https:// ("${raw}" does not).`)
    }
    if (url.username !== '' || url.password !== '') {
      throw new ModError('A mod link must not carry a user name or password.')
    }
    return url
  }

  /** The address without its `?mod=`, everything else kept. */
  public static withoutLink(href: string): string {
    const page = new URL(href)
    page.searchParams.delete('mod')
    return page.toString()
  }

  /** Keeps the link (or why it was refused) for the title screen, once. */
  public static setPending(link: URL | ModError | null): void {
    ModLink.pending = link
  }

  /** The link waiting to be offered (or why it was refused), taken: null the next time. */
  public static takePending(): URL | ModError | null {
    const url = ModLink.pending
    ModLink.pending = null
    return url
  }

  /** Fetches the mod at `url`. Runs nothing: a code mod comes back as its source. */
  public static async fetch(url: URL): Promise<LinkedMod> {
    let response: Response
    try {
      response = await ModLink.fetchFn(url.toString(), {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        cache: 'no-store',
        redirect: 'follow',
        signal: AbortSignal.timeout(ModLink.TIMEOUT_MS),
      })
    } catch (e) {
      const why =
        e instanceof Error && e.name === 'TimeoutError'
          ? 'it took too long'
          : 'the site did not answer, or does not let other sites fetch from it (CORS)'
      throw new ModError(`The mod at ${url.host} could not be fetched: ${why}.`)
    }
    if (!response.ok) {
      throw new ModError(
        `The mod at ${url.host} could not be fetched: ${response.status} ${response.statusText}.`.replace(
          ' .',
          '.',
        ),
      )
    }
    const length = Number(response.headers.get('content-length') ?? 0)
    if (length > ModLink.MAX_CHARS) {
      throw new ModError(`The file at ${url.host} is too large to be a mod.`)
    }
    const source = await response.text()
    if (source.length > ModLink.MAX_CHARS) {
      throw new ModError(`The file at ${url.host} is too large to be a mod.`)
    }
    const at = response.url !== '' ? new URL(response.url) : url
    const type = response.headers.get('content-type') ?? ''
    const code = /\.m?js$/i.test(at.pathname) || /javascript|ecmascript/i.test(type)
    return { url, code, source }
  }
}
