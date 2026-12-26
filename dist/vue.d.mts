/// <reference path="./editor.d.ts" />
import type { DefineComponent } from "vue";

export type ImageEditorMethods = {
  getInstance(): tuiImageEditor.ImageEditor;
  getRootElement(): HTMLDivElement;
  invoke(method: string, ...args: any[]): any;
};

/** The same component as @toast-ui/vue-image-editor, for Vue 3. */
declare const ImageEditor: DefineComponent<{ includeUi?: boolean; options?: tuiImageEditor.IOptions }, {}, {}, {}, ImageEditorMethods>;
export default ImageEditor;
export { ImageEditor };
