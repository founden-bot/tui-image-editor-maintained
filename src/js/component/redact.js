import { fabric } from 'fabric';
import extend from 'tui-code-snippet/object/extend';
import Component from '@/interface/component';
import { cover } from '@/shared/redact';
import { componentNames, eventNames as events, fObjectOptions } from '@/consts';

const SMALLEST = 4;
let drawn = 0;

/**
 * Covers a part of the image with a picture painted new: from the area only its two main colors are read, so nothing of
 * what stood there is in the result. An ordinary blur or mosaic (the "filter" fill of a shape) can be worked back.
 * @class Redact
 * @extends {Component}
 * @ignore
 */
class Redact extends Component {
  constructor(graphics) {
    super(componentNames.REDACT, graphics);

    this.style = 'blur';
    this._start = null;
    this._frame = null;
    this._handlers = {
      mousedown: this._onMouseDown.bind(this),
      mousemove: this._onMouseMove.bind(this),
      mouseup: this._onMouseUp.bind(this),
    };
  }

  start({ style } = {}) {
    const canvas = this.getCanvas();
    this.style = style || this.style;
    canvas.selection = false;
    canvas.defaultCursor = 'crosshair';
    canvas.on('mouse:down', this._handlers.mousedown);
  }

  end() {
    const canvas = this.getCanvas();
    this._dropFrame();
    canvas.selection = true;
    canvas.defaultCursor = 'default';
    canvas.off('mouse:down', this._handlers.mousedown);
    canvas.off('mouse:move', this._handlers.mousemove);
    canvas.off('mouse:up', this._handlers.mouseup);
  }

  /**
   * Cover an area
   * @param {{left: number, top: number, width: number, height: number}} rect - left and top are the area's corner
   * @param {string} [style] - 'blur', 'pixelate' or 'solid'
   * @returns {?fabric.Object} the cover, or null for an area with no size inside the image
   */
  add(rect, style = this.style) {
    const canvas = this.getCanvas();
    // Whole pixels, rounded outwards: a half covered edge would keep a trace of what is under it.
    const left = Math.max(0, Math.floor(rect.left));
    const top = Math.max(0, Math.floor(rect.top));
    const width = Math.min(canvas.width, Math.ceil(rect.left + rect.width)) - left;
    const height = Math.min(canvas.height, Math.ceil(rect.top + rect.height)) - top;

    if (!(width > 0 && height > 0)) {
      return null;
    }

    const object = new fabric.Image(this._paint({ left, top, width, height }, style));
    object.set(
      extend({}, fObjectOptions.SELECTION_STYLE, this.graphics.controlStyle, {
        type: 'redaction',
        redactStyle: style,
        left: left + width / 2,
        top: top + height / 2,
        scaleX: width / object.width,
        scaleY: height / object.height,
        strokeWidth: 0,
        imageSmoothing: style !== 'pixelate',
        lockSkewingX: true,
        lockSkewingY: true,
      })
    );
    canvas.add(object);

    return object;
  }

  _paint(area, style) {
    if (style === 'solid') {
      const solid = document.createElement('canvas');
      solid.width = 8;
      solid.height = 8;
      const context = solid.getContext('2d');
      context.fillStyle = '#000';
      context.fillRect(0, 0, 8, 8);

      return solid;
    }
    const canvas = this.getCanvas();
    const viewport = canvas.viewportTransform;
    canvas.viewportTransform = [1, 0, 0, 1, 0, 0];
    const image = canvas.toCanvasElement(1, area);
    canvas.viewportTransform = viewport;

    const unit = Math.max(1, Math.max(canvas.width, canvas.height) / 1200);
    const cell = Math.max(6 * unit, Math.min(26 * unit, Math.min(area.width, area.height) / 3));

    drawn += 1;

    return cover(
      image,
      style,
      { x: 0, y: 0, w: image.width, h: image.height },
      cell,
      `tui-${drawn}`
    );
  }

  _onMouseDown({ e }) {
    const canvas = this.getCanvas();
    this._start = canvas.getPointer(e);
    this._frame = new fabric.Rect({
      left: this._start.x,
      top: this._start.y,
      width: 0,
      height: 0,
      originX: 'left',
      originY: 'top',
      fill: 'rgba(0, 0, 0, 0.35)',
      stroke: '#fff',
      strokeWidth: 1,
      strokeUniform: true,
      evented: false,
      selectable: false,
      excludeFromExport: true,
    });
    // Drawn on the layer above the image, so it is never an object of the picture and never in the history.
    canvas.on('mouse:move', this._handlers.mousemove);
    canvas.on('mouse:up', this._handlers.mouseup);
  }

  _onMouseMove({ e }) {
    if (!this._frame) {
      return;
    }
    const canvas = this.getCanvas();
    const context = canvas.contextTop;
    this._frame.set(this._area(canvas.getPointer(e)));
    canvas.clearContext(context);
    context.save();
    context.transform(...canvas.viewportTransform);
    this._frame.render(context);
    context.restore();
  }

  _onMouseUp({ e }) {
    const canvas = this.getCanvas();
    const area = this._start && this._area(canvas.getPointer(e));
    this._dropFrame();
    canvas.off('mouse:move', this._handlers.mousemove);
    canvas.off('mouse:up', this._handlers.mouseup);

    if (area && area.width >= SMALLEST && area.height >= SMALLEST) {
      const object = this.add(area);
      if (object) {
        object.set({ selectable: false, hoverCursor: 'crosshair' });
        this.fire(events.ADD_OBJECT, this.graphics.createObjectProperties(object));
        this.fire(events.OBJECT_ADDED, this.graphics.createObjectProperties(object));
      }
    }
  }

  _dropFrame() {
    const canvas = this.getCanvas();
    this._start = null;
    this._frame = null;
    if (canvas.contextTop) {
      canvas.clearContext(canvas.contextTop);
    }
  }

  _area({ x, y }) {
    return {
      left: Math.min(x, this._start.x),
      top: Math.min(y, this._start.y),
      width: Math.abs(x - this._start.x),
      height: Math.abs(y - this._start.y),
    };
  }
}

export default Redact;
