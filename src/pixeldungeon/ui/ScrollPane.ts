/*
 * Pixel Dungeon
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

import { toInt } from '@/java/lang'
import type { Touch } from '@/watabou/input/Touchscreen'
import { Camera } from '@/watabou/noosa/Camera'
import { ColorBlock } from '@/watabou/noosa/ColorBlock'
import { TouchArea } from '@/watabou/noosa/TouchArea'
import { Component } from '@/watabou/noosa/ui/Component'
import { PointF } from '@/watabou/utils/PointF'
import { PixelScene } from '@/pixeldungeon/scenes/PixelScene'

/**
 * A window onto a taller component, dragged with the mouse or a finger.
 *
 * The content gets a camera of its own, clipped to the pane's rectangle, and
 * scrolling moves that camera rather than the content -- which is why the
 * camera has to be registered and taken down by hand.
 */
const THUMB_COLOR = 0xff7b8073
const THUMB_ALPHA = 0.5

export class ScrollPane extends Component {
  protected controller!: TouchController
  // Upstream's TouchController is a non-static inner class and reads these
  // two directly. TypeScript has no inner classes and no same-module access to
  // private members, so the controller takes the pane as an argument and these
  // stay reachable rather than growing a set of accessors upstream never had.
  public content: Component
  public thumb!: ColorBlock

  protected minX = 0
  protected minY = 0
  protected maxX = 0
  protected maxY = 0

  constructor(content: Component) {
    super()

    this.content = content
    this.addToBack(content)

    this.width = content.getWidth()
    this.height = content.getHeight()

    content.camera = new Camera(0, 0, 1, 1, PixelScene.defaultZoom)
    Camera.add(content.camera)
  }

  public override destroy(): void {
    super.destroy()
    if (this.content.camera !== null) {
      Camera.remove(this.content.camera)
    }
  }

  public scrollTo(x: number, y: number): void {
    this.content.camera?.scroll.set(x, y)
  }

  protected override createChildren(): void {
    this.controller = new TouchController(this)
    this.add(this.controller)

    this.thumb = new ColorBlock(1, 1, THUMB_COLOR)
    this.thumb.am = THUMB_ALPHA
    this.add(this.thumb)
  }

  protected override layout(): void {
    this.content.setPos(0, 0)
    this.controller.x = this.x
    this.controller.y = this.y
    this.controller.width = this.width
    this.controller.height = this.height

    const p = this.getCamera()?.cameraToScreen(this.x, this.y)
    const cs = this.content.camera
    if (p !== undefined && cs !== null) {
      cs.x = p.x
      cs.y = p.y
      cs.resize(toInt(this.width), toInt(this.height))
    }

    this.thumb.visible = this.height < this.content.getHeight()
    if (this.thumb.visible) {
      this.thumb.scale.set(2, (this.height * this.height) / this.content.getHeight())
      this.thumb.x = this.right() - this.thumb.getWidth()
      this.thumb.y = this.y
    }
  }

  public getContent(): Component {
    return this.content
  }

  /** Overridden by panes that do something when their content is tapped. */
  public onClick(_x: number, _y: number): void {}
}

/**
 * Upstream this is a non-static inner class, so it reads the pane's fields
 * directly. TypeScript has no such thing, so it takes the pane as an argument.
 */
class TouchController extends TouchArea {
  private readonly pane: ScrollPane
  private readonly dragThreshold: number

  private dragging = false
  private lastPos = new PointF()

  constructor(pane: ScrollPane) {
    super(0, 0, 0, 0)
    this.pane = pane
    this.dragThreshold = PixelScene.defaultZoom * 8
  }

  protected override onClick(touch: Touch): void {
    if (this.dragging) {
      this.dragging = false
      this.pane.thumb.am = THUMB_ALPHA
    } else {
      const camera = this.pane.content.camera
      if (camera !== null) {
        const p = camera.screenToCamera(toInt(touch.current.x), toInt(touch.current.y))
        this.pane.onClick(p.x, p.y)
      }
    }
  }

  protected override onDrag(t: Touch): void {
    if (this.dragging) {
      const pane = this.pane
      const content = pane.content
      const c = content.camera
      if (c === null) {
        return
      }

      c.scroll.offsetPoint(PointF.diff(this.lastPos, t.current).invScale(c.zoom))
      if (c.scroll.x + pane.getWidth() > content.getWidth()) {
        c.scroll.x = content.getWidth() - pane.getWidth()
      }
      if (c.scroll.x < 0) {
        c.scroll.x = 0
      }
      if (c.scroll.y + pane.getHeight() > content.getHeight()) {
        c.scroll.y = content.getHeight() - pane.getHeight()
      }
      if (c.scroll.y < 0) {
        c.scroll.y = 0
      }

      // `y` is protected on Component, so the public edge accessor stands in for
      // what upstream reads straight off the enclosing instance.
      pane.thumb.y = pane.top() + (pane.getHeight() * c.scroll.y) / content.getHeight()

      this.lastPos.setPoint(t.current)
    } else if (PointF.distance(t.current, t.start) > this.dragThreshold) {
      this.dragging = true
      this.lastPos.setPoint(t.current)
      this.pane.thumb.am = 1
    }
  }
}
