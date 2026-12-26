import '@/polyfill';
import { fabric } from 'fabric';
import ImageEditor from '@/imageEditor';
import '@css/index.styl';
import '@/extension/handles';

// commands
import '@/command/addIcon';
import '@/command/addImageObject';
import '@/command/addObject';
import '@/command/addShape';
import '@/command/addText';
import '@/command/applyFilter';
import '@/command/changeIconColor';
import '@/command/changeShape';
import '@/command/changeText';
import '@/command/changeTextStyle';
import '@/command/clearObjects';
import '@/command/flip';
import '@/command/loadImage';
import '@/command/removeFilter';
import '@/command/removeObject';
import '@/command/resizeCanvasDimension';
import '@/command/rotate';
import '@/command/setObjectProperties';
import '@/command/setObjectPosition';
import '@/command/changeSelection';
import '@/command/resize';

// For pages that draw on the editor's own canvas: objects must come from this Fabric.js, not from another copy.
ImageEditor.fabric = fabric;

export default ImageEditor;
export { ImageEditor };
