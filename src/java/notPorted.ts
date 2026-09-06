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

/**
 * Marks a code path that exists upstream but is not ported yet.
 *
 * The vertical-slice strategy implements only the paths needed to generate,
 * draw and walk a level; everything else lands as one of these. They are
 * deliberately loud — a forgotten stub is the main risk of this approach, so it
 * throws rather than returning a plausible default that would fail silently
 * somewhere far away.
 *
 * Every call site is greppable, and `pnpm stubs` counts them:
 *
 *     grep -rn "notPorted(" src --include=*.ts
 *
 * No upstream counterpart.
 */
export function notPorted(what: string): never {
  throw new Error(
    `Not ported yet: ${what}. ` + `This path is stubbed by the vertical-slice port; see PORTING.md.`,
  )
}

/**
 * The same marker for paths that must not throw — a per-frame or per-turn hook
 * the slice can safely skip. Warns once per site instead of aborting.
 */
const warned = new Set<string>()

export function skipped(what: string): void {
  if (!warned.has(what)) {
    warned.add(what)
    console.warn(`Not ported yet (skipped): ${what}`)
  }
}
