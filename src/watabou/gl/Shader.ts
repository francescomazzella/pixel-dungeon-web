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

import { gl } from './context'

/**
 * The game's shaders are GLSL ES 1.00 (`attribute`/`varying`/`gl_FragColor`),
 * which WebGL2 still accepts when no `#version` directive is given. That lets
 * every shader source in the port stay byte-identical to upstream.
 */
export class Shader {
  public static get VERTEX(): number {
    return gl.VERTEX_SHADER
  }

  public static get FRAGMENT(): number {
    return gl.FRAGMENT_SHADER
  }

  private readonly _handle: WebGLShader

  constructor(type: number) {
    const handle = gl.createShader(type)
    if (handle === null) {
      throw new Error('Failed to create shader')
    }
    this._handle = handle
  }

  public handle(): WebGLShader {
    return this._handle
  }

  public source(src: string): void {
    gl.shaderSource(this._handle, src)
  }

  public compile(): void {
    gl.compileShader(this._handle)

    if (!gl.getShaderParameter(this._handle, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(this._handle) ?? 'Shader compilation failed')
    }
  }

  public delete(): void {
    gl.deleteShader(this._handle)
  }

  public static createCompiled(type: number, src: string): Shader {
    const shader = new Shader(type)
    shader.source(src)
    shader.compile()
    return shader
  }
}
