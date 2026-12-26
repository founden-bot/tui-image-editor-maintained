import { defineComponent, h, markRaw, toRaw } from "vue";
import ImageEditorClass from "#editor";

const EVENTS = ["addText", "mousedown", "objectActivated", "objectAdded", "objectModified", "objectMoved", "objectRemoved", "objectRotated", "objectScaled", "redoStackChanged", "selectionCleared", "selectionCreated", "textChanged", "textEditing", "undoStackChanged"];

/** The same component as @toast-ui/vue-image-editor, for Vue 3: `includeUi`, `options`, every event, invoke() and getRootElement(). */
export const ImageEditor = defineComponent({
  name: "TuiImageEditor",
  props: { includeUi: { type: Boolean, default: true }, options: { type: Object, default: () => ({}) } },
  emits: EVENTS,
  mounted() {
    const options = { ...toRaw(this.options) };
    if (this.includeUi) options.includeUI = options.includeUI || {};
    else delete options.includeUI;
    this.editorInstance = markRaw(new ImageEditorClass(this.$refs.tuiImageEditor, options));
    for (const name of EVENTS) this.editorInstance.on(name, (...args) => this.$emit(name, ...args));
  },
  beforeUnmount() {
    if (this.editorInstance) this.editorInstance.destroy();
    this.editorInstance = null;
  },
  methods: {
    getInstance() { return this.editorInstance; },
    getRootElement() { return this.$refs.tuiImageEditor; },
    invoke(method, ...args) {
      const editor = this.editorInstance;
      return editor && typeof editor[method] === "function" ? editor[method](...args) : null;
    },
  },
  render() {
    return h("div", { ref: "tuiImageEditor", style: { height: "100%" } });
  },
});

export default ImageEditor;
