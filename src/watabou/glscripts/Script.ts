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

import type { NoArgType } from '@/java/lang'
import { Program } from '@/watabou/gl/Program'
import { Shader } from '@/watabou/gl/Shader'

/**
 * A cache of linked shader programs keyed by class, so that switching between
 * the handful of scripts the game uses costs one `useProgram` rather than a
 * recompile. Java keys the map on `Class<? extends Script>`; TypeScript
 * constructor values work the same way.
 */
export class Script extends Program {
  private static readonly all = new Map<NoArgType<Script>, Script>()

  private static curScript: Script | null = null
  private static curScriptClass: NoArgType<Script> | null = null

  public static use<T extends Script>(c: NoArgType<T>): T {
    if (c !== (Script.curScriptClass as unknown as NoArgType<T>)) {
      let script = Script.all.get(c as unknown as NoArgType<Script>)
      if (script === undefined) {
        script = new c()
        Script.all.set(c as unknown as NoArgType<Script>, script)
      }

      if (Script.curScript !== null) {
        Script.curScript.unuse()
      }

      Script.curScript = script
      Script.curScriptClass = c as unknown as NoArgType<Script>
      Script.curScript.use()
    }

    return Script.curScript as T
  }

  public static reset(): void {
    for (const script of Script.all.values()) {
      script.delete()
    }
    Script.all.clear()

    Script.curScript = null
    Script.curScriptClass = null
  }

  /** Splits one source string into its vertex and fragment halves at `//\n`. */
  public compile(src: string): void {
    const srcShaders = src.split('//\n')
    this.attach(Shader.createCompiled(Shader.VERTEX, srcShaders[0]))
    this.attach(Shader.createCompiled(Shader.FRAGMENT, srcShaders[1]))
    this.link()
  }

  public unuse(): void {}
}
