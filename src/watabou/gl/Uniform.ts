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

export class Uniform {
  private readonly _location: WebGLUniformLocation | null

  constructor(location: WebGLUniformLocation | null) {
    this._location = location
  }

  public location(): WebGLUniformLocation | null {
    return this._location
  }

  public value(value: number): void {
    gl.uniform1i(this._location, value)
  }

  public value1f(value: number): void {
    gl.uniform1f(this._location, value)
  }

  public value2f(v1: number, v2: number): void {
    gl.uniform2f(this._location, v1, v2)
  }

  public value4f(v1: number, v2: number, v3: number, v4: number): void {
    gl.uniform4f(this._location, v1, v2, v3, v4)
  }

  public valueM3(value: Float32Array): void {
    gl.uniformMatrix3fv(this._location, false, value)
  }

  public valueM4(value: Float32Array): void {
    gl.uniformMatrix4fv(this._location, false, value)
  }
}
