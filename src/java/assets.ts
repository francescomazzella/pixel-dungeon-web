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

/**
 * Where asset files live.
 *
 * Upstream reads assets out of the APK via `AssetManager`; on the web they are
 * static files, and every subsystem that loads one (textures, samples, music)
 * resolves its path through here.
 *
 * No upstream counterpart.
 */
export let assetBase = 'assets/'

export function setAssetBase(base: string): void {
  assetBase = base.endsWith('/') ? base : base + '/'
}

export function assetPath(name: string): string {
  return assetBase + name
}
