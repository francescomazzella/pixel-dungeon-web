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

import { describe, expect, it, vi } from 'vitest'

/**
 * Guards against import-cycle initialisation errors.
 *
 * The Actor/Char/Level cluster is mutually recursive. In ES modules that is only
 * safe while no module reads another *during evaluation* — and the classic way
 * to break it is a base class importing its own subclass at runtime, so that
 * the subclass's `extends Base` runs before Base exists. Whether that fires
 * depends on which module happens to load first, so a typecheck and ordinary
 * tests can pass while the app fails to boot.
 *
 * This loads every module as the *first* import of a fresh module graph, so no
 * load order can hide such a cycle.
 */

const modules = import.meta.glob(['/src/**/*.ts', '!/src/**/*.test.ts', '!/src/main.ts'])

describe('every module loads first without an initialisation error', () => {
  for (const [path, load] of Object.entries(modules)) {
    it(path.replace('/src/', ''), async () => {
      vi.resetModules()
      await expect(load()).resolves.toBeDefined()
    })
  }
})
