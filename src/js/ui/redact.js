import Submenu from '@/ui/submenuBase';
import templateHtml from '@/ui/template/submenu/redact';
import { assignmentForDestroy } from '@/util';

const STYLES = ['blur', 'pixelate', 'solid'];
// Never a bare 'blur': on a page with Tailwind that class blurs the button itself.
const classOf = (style) => `redact-${style}`;

/**
 * Redact ui class
 * @class
 * @ignore
 */
class Redact extends Submenu {
  constructor(subMenuElement, { locale, makeSvgIcon, menuBarPosition, usageStatistics, defaults = {} }) {
    super(subMenuElement, {
      locale,
      name: 'redact',
      makeSvgIcon,
      menuBarPosition,
      templateHtml,
      usageStatistics,
    });
    this.type = null;
    this.lastType = STYLES.indexOf(defaults.style) > -1 ? defaults.style : STYLES[0];
    this._quiet = false;
    this._els = { buttons: this.selector('.tie-redact-button') };
  }

  destroy() {
    this._els.buttons.removeEventListener('click', this.eventHandler.changeStyle);
    assignmentForDestroy(this);
  }

  addEvent(actions) {
    this.actions = actions;
    this.eventHandler.changeStyle = this._changeStyle.bind(this);
    this._els.buttons.addEventListener('click', this.eventHandler.changeStyle);
  }

  /** Opening the tool is enough to draw: no style has to be chosen first. */
  changeStartMode() {
    if (!this._quiet) {
      this._draw(this.lastType);
    }
  }

  /** Opens the menu for a cover that was picked, without starting a new one. */
  openQuietly(open) {
    this._quiet = true;
    open();
    this._quiet = false;
  }

  /** Covers can be moved, sized and removed while no style is chosen. */
  changeStandbyMode() {
    this.type = null;
    this.actions.stopDrawingMode();
    this.actions.changeSelectableAll(true);
    this._els.buttons.classList.remove(...STYLES.map(classOf));
  }

  _changeStyle(event) {
    const button = event.target.closest('.tui-image-editor-button');
    if (!button) {
      return;
    }
    const type = this.getButtonType(button, STYLES);
    if (this.type === type) {
      this.changeStandbyMode();
    } else {
      this._draw(type);
    }
  }

  _draw(type) {
    this.changeStandbyMode();
    this.type = type;
    this.lastType = type;
    this._els.buttons.classList.add(classOf(type));
    this.actions.discardSelection();
    this.actions.changeSelectableAll(false);
    this.actions.startRedact(type);
  }
}

export default Redact;
