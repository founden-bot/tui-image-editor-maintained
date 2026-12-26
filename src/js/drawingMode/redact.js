import DrawingMode from '@/interface/drawingMode';
import { drawingModes, componentNames as components } from '@/consts';

/**
 * RedactDrawingMode class
 * @class
 * @ignore
 */
class RedactDrawingMode extends DrawingMode {
  constructor() {
    super(drawingModes.REDACT);
  }

  start(graphics, options) {
    graphics.getComponent(components.REDACT).start(options);
  }

  end(graphics) {
    graphics.getComponent(components.REDACT).end();
  }
}

export default RedactDrawingMode;
