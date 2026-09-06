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
 * The rendering context.
 *
 * Upstream calls `GLES20.glFoo(...)` statically, because on Android the GL
 * context is ambient. The web has no such global, so the context lives here and
 * the ported `glwrap` classes import it. It is a live binding: `initGL` assigns
 * it once at startup and every importer sees the assignment.
 *
 * No upstream counterpart.
 */
export let gl: WebGL2RenderingContext = null as unknown as WebGL2RenderingContext

export function initGL(canvas: HTMLCanvasElement): WebGL2RenderingContext {
  const context = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
    preserveDrawingBuffer: false,
    powerPreference: 'high-performance',
  })

  if (context === null) {
    throw new Error('WebGL2 is not available in this browser')
  }

  gl = context
  return gl
}
