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

import { Script } from '@/watabou/glscripts/Script'
import { Attribute, VertexBuffer } from '@/watabou/gl/Attribute'
import { gl } from '@/watabou/gl/context'
import { Quad } from '@/watabou/gl/Quad'
import type { Uniform } from '@/watabou/gl/Uniform'
import { Camera } from './Camera'
import { Game } from './Game'

/**
 * The workhorse shader: a textured quad with a per-channel multiply and add.
 *
 * The GLSL below is byte-identical to upstream. It is GLSL ES 1.00, which WebGL2
 * still accepts in the absence of a `#version` directive.
 */
export class NoosaScript extends Script {
  public uCamera: Uniform
  public uModel: Uniform
  public uTex: Uniform
  public uColorM: Uniform
  public uColorA: Uniform
  public aXY: Attribute
  public aUV: Attribute

  private lastCamera: Camera | null = null

  constructor() {
    super()
    this.compile(this.shader())

    this.uCamera = this.uniform('uCamera')
    this.uModel = this.uniform('uModel')
    this.uTex = this.uniform('uTex')
    this.uColorM = this.uniform('uColorM')
    this.uColorA = this.uniform('uColorA')
    this.aXY = this.attribute('aXYZW')
    this.aUV = this.attribute('aUV')
  }

  public override use(): void {
    super.use()

    this.aXY.enable()
    this.aUV.enable()
  }

  /**
   * Upstream hands `glVertexAttribPointer` a client-side `FloatBuffer` and seeks
   * it to float position 0 or 2. WebGL has no client-side arrays, so the data is
   * uploaded to a shared buffer first and the attributes take float offsets.
   */
  private bindVertices(vertices: Float32Array): void {
    VertexBuffer.upload(vertices)

    this.aXY.vertexPointer(2, 4, 0)
    this.aUV.vertexPointer(2, 4, 2)
  }

  public drawElements(vertices: Float32Array, indices: WebGLBuffer, size: number): void {
    this.bindVertices(vertices)

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices)
    gl.drawElements(gl.TRIANGLES, size, gl.UNSIGNED_SHORT, 0)
  }

  public drawQuad(vertices: Float32Array): void {
    this.bindVertices(vertices)

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, Quad.getIndices(1))
    gl.drawElements(gl.TRIANGLES, Quad.SIZE, gl.UNSIGNED_SHORT, 0)
  }

  public drawQuadSet(vertices: Float32Array, size: number): void {
    if (size === 0) {
      return
    }

    this.bindVertices(vertices)

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, Quad.getIndices(size))
    gl.drawElements(gl.TRIANGLES, Quad.SIZE * size, gl.UNSIGNED_SHORT, 0)
  }

  public lighting(
    rm: number,
    gm: number,
    bm: number,
    am: number,
    ra: number,
    ga: number,
    ba: number,
    aa: number,
  ): void {
    this.uColorM.value4f(rm, gm, bm, am)
    this.uColorA.value4f(ra, ga, ba, aa)
  }

  public resetCamera(): void {
    this.lastCamera = null
  }

  public setCamera(camera: Camera | null): void {
    if (camera === null) {
      camera = Camera.main
    }
    if (camera !== this.lastCamera) {
      this.lastCamera = camera
      this.uCamera.valueM4(camera.matrix)

      gl.scissor(
        camera.x,
        Game.height - camera.screenHeight - camera.y,
        camera.screenWidth,
        camera.screenHeight,
      )
    }
  }

  public static get(): NoosaScript {
    return Script.use(NoosaScript)
  }

  protected shader(): string {
    return NoosaScript.SHADER
  }

  private static readonly SHADER =
    'uniform mat4 uCamera;' +
    'uniform mat4 uModel;' +
    'attribute vec4 aXYZW;' +
    'attribute vec2 aUV;' +
    'varying vec2 vUV;' +
    'void main() {' +
    '  gl_Position = uCamera * uModel * aXYZW;' +
    '  vUV = aUV;' +
    '}' +
    '//\n' +
    'precision mediump float;' +
    'varying vec2 vUV;' +
    'uniform sampler2D uTex;' +
    'uniform vec4 uColorM;' +
    'uniform vec4 uColorA;' +
    'void main() {' +
    '  gl_FragColor = texture2D( uTex, vUV ) * uColorM + uColorA;' +
    '}'
}
