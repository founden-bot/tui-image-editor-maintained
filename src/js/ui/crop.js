import forEach from 'tui-code-snippet/collection/forEach';
import Submenu from '@/ui/submenuBase';
import templateHtml from '@/ui/template/submenu/crop';
import { assignmentForDestroy, readSize } from '@/util';

const SHAPES = ['free', '1:1', '3:2', '4:3', '5:4', '7:5', '16:9'];
const KNOWN = {
  free: { name: 'none', label: 'Custom', ratio: null },
  '1:1': { name: 'square', label: 'Square', ratio: 1 },
};

/**
 * The shapes the page asks for, in its order; the usual ones when it asks for none
 * @param {Array} [given] - "free", "16:9", "1200x630", a number or an object with a label
 * @returns {Array.<{name: string, label: string, ratio: ?number}>}
 */
const readShapes = (given) => {
  const shapes = (given || SHAPES)
    .map((value) => {
      const size = readSize(value);

      return (
        KNOWN[value] ||
        (size &&
          size.width &&
          size.height && {
            name: size.label.replace(/[^\w-]+/g, '-'),
            label: size.label,
            ratio: size.width / size.height,
          })
      );
    })
    .filter(Boolean);

  return shapes.length ? shapes : readShapes();
};

/**
 * Crop ui class
 * @class
 * @ignore
 */
class Crop extends Submenu {
  constructor(subMenuElement, { locale, makeSvgIcon, menuBarPosition, usageStatistics, ratios }) {
    const shapes = readShapes(ratios);

    super(subMenuElement, {
      locale,
      name: 'crop',
      makeSvgIcon,
      menuBarPosition,
      templateHtml,
      usageStatistics,
      ratios: shapes,
    });

    this.status = 'active';
    this._shapes = shapes;

    this._els = {
      apply: this.selector('.tie-crop-button .apply'),
      cancel: this.selector('.tie-crop-button .cancel'),
      preset: this.selector('.tie-crop-preset-button'),
    };

    this.defaultPresetButton = this._els.preset.querySelector('.preset');
  }

  /**
   * Destroys the instance.
   */
  destroy() {
    this._removeEvent();

    assignmentForDestroy(this);
  }

  /**
   * Add event for crop
   * @param {Object} actions - actions for crop
   *   @param {Function} actions.crop - crop action
   *   @param {Function} actions.cancel - cancel action
   *   @param {Function} actions.preset - draw rectzone at a predefined ratio
   */
  addEvent(actions) {
    const apply = this._applyEventHandler.bind(this);
    const cancel = this._cancelEventHandler.bind(this);
    const cropzonePreset = this._cropzonePresetEventHandler.bind(this);

    this.eventHandler = {
      apply,
      cancel,
      cropzonePreset,
    };

    this.actions = actions;
    this._els.apply.addEventListener('click', apply);
    this._els.cancel.addEventListener('click', cancel);
    this._els.preset.addEventListener('click', cropzonePreset);
  }

  /**
   * Remove event
   * @private
   */
  _removeEvent() {
    this._els.apply.removeEventListener('click', this.eventHandler.apply);
    this._els.cancel.removeEventListener('click', this.eventHandler.cancel);
    this._els.preset.removeEventListener('click', this.eventHandler.cropzonePreset);
  }

  _applyEventHandler() {
    this.actions.crop();
    this._els.apply.classList.remove('active');
  }

  _cancelEventHandler() {
    this.actions.cancel();
    this._els.apply.classList.remove('active');
  }

  _cropzonePresetEventHandler(event) {
    const button = event.target.closest('.tui-image-editor-button.preset');
    if (button) {
      this._setPresetButtonActive(button);
      this.actions.preset(this._shapes[button.dataset.index].ratio);
    }
  }

  /**
   * Executed when the menu starts.
   */
  changeStartMode() {
    this.actions.modeChange('crop');
    // A page that leaves the free shape out wants a picture of a given shape: its frame stands ready.
    if (this._shapes[0].ratio) {
      this.actions.preset(this._shapes[0].ratio);
    }
  }

  /**
   * Returns the menu to its default state.
   */
  changeStandbyMode() {
    this.actions.stopDrawingMode();
    this._setPresetButtonActive();
  }

  /**
   * Change apply button status
   * @param {Boolean} enableStatus - apply button status
   */
  changeApplyButtonStatus(enableStatus) {
    if (enableStatus) {
      this._els.apply.classList.add('active');
    } else {
      this._els.apply.classList.remove('active');
    }
  }

  /**
   * Set preset button to active status
   * @param {HTMLElement} button - event target element
   * @private
   */
  _setPresetButtonActive(button = this.defaultPresetButton) {
    forEach(this._els.preset.querySelectorAll('.preset'), (presetButton) => {
      presetButton.classList.remove('active');
    });

    if (button) {
      button.classList.add('active');
    }
  }
}

export default Crop;
