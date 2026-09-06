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

import { Attribute } from './Attribute'
import { gl } from './context'
import type { Shader } from './Shader'
import { Uniform } from './Uniform'

export class Program {
  private readonly _handle: WebGLProgram

  constructor() {
    const handle = gl.createProgram()
    if (handle === null) {
      throw new Error('Failed to create program')
    }
    this._handle = handle
  }

  public handle(): WebGLProgram {
    return this._handle
  }

  public attach(shader: Shader): void {
    gl.attachShader(this._handle, shader.handle())
  }

  public link(): void {
    gl.linkProgram(this._handle)

    if (!gl.getProgramParameter(this._handle, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(this._handle) ?? 'Program linking failed')
    }
  }

  public attribute(name: string): Attribute {
    return new Attribute(gl.getAttribLocation(this._handle, name))
  }

  public uniform(name: string): Uniform {
    return new Uniform(gl.getUniformLocation(this._handle, name))
  }

  public use(): void {
    gl.useProgram(this._handle)
  }

  public delete(): void {
    gl.deleteProgram(this._handle)
  }

  public static create(...shaders: Shader[]): Program {
    const program = new Program()
    for (let i = 0; i < shaders.length; i++) {
      program.attach(shaders[i])
    }
    program.link()
    return program
  }
}
