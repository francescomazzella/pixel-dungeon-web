/*
 * Pixel Dungeon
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
import { toInt } from '@/java/lang'
import type { Touch } from '@/watabou/input/Touchscreen'
import { Wheel, type WheelInput } from '@/watabou/input/Wheel'
import { Game } from '@/watabou/noosa/Game'
import type { Listener } from '@/watabou/utils/Signal'
import type { Camera } from '@/watabou/noosa/Camera'
import { TouchArea } from '@/watabou/noosa/TouchArea'
import { GameMath } from '@/watabou/utils/misc'
import { PointF } from '@/watabou/utils/PointF'
import { DungeonTilemap } from '@/pixeldungeon/DungeonTilemap'
import { PixelDungeon } from '@/pixeldungeon/PixelDungeon'
import { GameScene } from './GameScene'
import { PixelScene } from './PixelScene'

export interface CellSelectorListener {
  onSelect(cell: number | null): void
  prompt(): string | null
}

/**
 * Input over the map: a tap selects a cell, a drag pans the camera, and a
 * two-finger pinch zooms it. Whoever holds `listener` decides what a selected
 * cell means — by default the hero walks to it.
 */
export class CellSelector extends TouchArea {
  public listener: CellSelectorListener | null = null

  public enabled = false

  private dragThreshold: number

  private pinching = false
  private another: Touch | null = null
  private startZoom = 0
  private startSpan = 0

  private dragging = false
  private lastPos = new PointF()

  constructor(map: DungeonTilemap) {
    super(map)
    this.camera = map.getCamera()

    this.dragThreshold = (PixelScene.defaultZoom * DungeonTilemap.SIZE) / 2

    Wheel.event.add(this.wheelListener)
  }

  public override destroy(): void {
    Wheel.event.remove(this.wheelListener)
    clearTimeout(this.snapTimer)
    super.destroy()
  }

  private cam(): Camera {
    return this.camera as Camera
  }

  private snapTimer = 0

  /**
   * Web addition (PORTING.md, "Divergences"): a mouse wheel steps the zoom one
   * level a notch; a trackpad pinch zooms smoothly and settles on a whole level
   * when it stops, as a two-finger pinch does; a trackpad's two-finger scroll
   * pans, as a drag does. Each zoom is saved as a pinch's is.
   */
  private readonly wheelListener: Listener<WheelInput> = {
    onSignal: (e: WheelInput): void => {
      const cam = this.cam()
      if (e.pinch) {
        // A gesture fires dozens of small deltas, so the per-event factor stays
        // gentle: the zoom doubles over roughly 140 CSS pixels of pinch.
        this.zoomTo(cam.zoom * Math.exp((-e.deltaY / Game.density) * 0.005))
        clearTimeout(this.snapTimer)
        this.snapTimer = window.setTimeout(() => this.settleZoom(), 150)
      } else if (e.notched) {
        this.zoomTo(cam.zoom + (e.deltaY < 0 ? 1 : -1))
        this.settleZoom()
      } else {
        cam.target = null
        cam.scroll.offset(e.deltaX / cam.zoom, e.deltaY / cam.zoom)
      }
    },
  }

  private zoomTo(value: number): void {
    const cam = this.cam()
    const next = GameMath.gate(PixelScene.minZoom, value, PixelScene.maxZoom)
    if (next !== cam.zoom) {
      cam.setZoom(next)
    }
  }

  /** Pixel art only looks right at whole zoom levels; the end of a pinch rounds the same way. */
  private settleZoom(): void {
    const zoom = Math.round(this.cam().zoom)
    this.cam().setZoom(zoom)
    PixelDungeon.setZoom(toInt(zoom - PixelScene.defaultZoom))
  }

  protected override onClick(touch: Touch): void {
    if (this.dragging) {
      this.dragging = false
    } else {
      this.select(
        (this.target as DungeonTilemap).screenToTile(toInt(touch.current.x), toInt(touch.current.y)),
      )
    }
  }

  public select(cell: number): void {
    if (this.enabled && this.listener !== null && cell !== -1) {
      this.listener.onSelect(cell)
      GameScene.ready()
    } else {
      GameScene.cancel()
    }
  }

  protected override onTouchDown(t: Touch): void {
    const touch = this.touch
    if (touch !== null && t !== touch && this.another === null) {
      if (!touch.down) {
        this.touch = t
        this.onTouchDown(t)
        return
      }

      this.pinching = true

      this.another = t
      this.startSpan = PointF.distance(touch.current, t.current)
      this.startZoom = this.cam().zoom

      this.dragging = false
    }
  }

  protected override onTouchUp(t: Touch): void {
    if (this.pinching && (t === this.touch || t === this.another)) {
      this.pinching = false

      const zoom = Math.round(this.cam().zoom)
      this.cam().setZoom(zoom)
      PixelDungeon.setZoom(toInt(zoom - PixelScene.defaultZoom))

      this.dragging = true
      if (t === this.touch) {
        this.touch = this.another
      }
      this.another = null
      if (this.touch !== null) {
        this.lastPos.setPoint(this.touch.current)
      }
    }
  }

  protected override onDrag(t: Touch): void {
    const cam = this.cam()
    cam.target = null

    if (this.pinching && this.touch !== null && this.another !== null) {
      const curSpan = PointF.distance(this.touch.current, this.another.current)
      cam.setZoom(
        GameMath.gate(PixelScene.minZoom, (this.startZoom * curSpan) / this.startSpan, PixelScene.maxZoom),
      )
    } else {
      if (!this.dragging && PointF.distance(t.current, t.start) > this.dragThreshold) {
        this.dragging = true
        this.lastPos.setPoint(t.current)
      } else if (this.dragging) {
        cam.scroll.offsetPoint(PointF.diff(this.lastPos, t.current).invScale(cam.zoom))
        this.lastPos.setPoint(t.current)
      }
    }
  }

  public cancel(): void {
    if (this.listener !== null) {
      this.listener.onSelect(null)
    }

    GameScene.ready()
  }
}
