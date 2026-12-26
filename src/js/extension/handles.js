import { fabric } from 'fabric';
import { screenScale } from '@/util';

/*
 * Handles and frames keep their size on the screen, however large the picture is. Fabric draws them in the picture's own
 * pixels, so on a photo of 6000 pixels shown at 700 a handle of 16 was a dot of 2 that nobody could catch.
 * A size set larger by the page stays: it is only ever raised to what 16 pixels on the screen need.
 */
const LARGEST_RAISED = 16;
const TURN_HANDLE = -40;
const { prototype } = fabric.Object;

const raised = (size, scale) => Math.max(size, Math.min(size, LARGEST_RAISED) * scale);

const onScreen = (work) =>
  function (...args) {
    const { cornerSize, touchCornerSize, borderScaleFactor } = this;
    const scale = screenScale(this.canvas);

    this.cornerSize = raised(cornerSize, scale);
    this.touchCornerSize = touchCornerSize * scale;
    this.borderScaleFactor = Math.max(borderScaleFactor, scale);
    try {
      return work.apply(this, args);
    } finally {
      this.cornerSize = cornerSize;
      this.touchCornerSize = touchCornerSize;
      this.borderScaleFactor = borderScaleFactor;
    }
  };

const { _renderControls, _setCornerCoords, _findTargetCorner } = prototype;

prototype._renderControls = onScreen(_renderControls);
prototype._setCornerCoords = onScreen(function () {
  this._handleScale = screenScale(this.canvas);
  _setCornerCoords.call(this);
});

// The page may have made the editor larger or smaller since the handles were placed.
prototype._findTargetCorner = function (...args) {
  if (this.oCoords && this._handleScale !== screenScale(this.canvas)) {
    this.setCoords();
  }

  return _findTargetCorner.apply(this, args);
};

const { mtr } = prototype.controls;
const { positionHandler } = mtr;

mtr.positionHandler = function (dim, finalMatrix, object, control) {
  this.offsetY = TURN_HANDLE * screenScale(object.canvas);

  return positionHandler.call(this, dim, finalMatrix, object, control);
};
