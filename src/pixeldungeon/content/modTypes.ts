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
 * The types a code mod is written against, for one written in TypeScript:
 *
 *   import type { ModApi, ModData } from '../../src/pixeldungeon/content/modTypes'
 *   export const mod: ModData = { id: 'mymod', name: 'My mod', ... }
 *   export function register(api: ModApi): void { ... }
 *
 * Type imports only: they are gone once compiled (`pnpm mod build`), so the
 * mod's .js stands alone. Web addition (MODDING.md, "Code mods in TypeScript").
 */
import type { CodeModule } from './Mods'

export type { ModApi } from './ModApi'
export type { ModDef } from './Mods'
export type * from './types'

/** A code mod's `mod`: what a JSON mod holds, less its format. */
export type ModData = NonNullable<CodeModule['mod']>

/** An instance of one of the classes `api.classes` gives, by name: `Game<'Mob'>`. */
export type Game<K extends keyof import('./ModApi').ModApi['classes']> = InstanceType<
  import('./ModApi').ModApi['classes'][K]
>
