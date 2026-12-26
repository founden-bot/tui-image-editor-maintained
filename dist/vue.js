var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/vue.js
var vue_exports = {};
__export(vue_exports, {
  ImageEditor: () => ImageEditor,
  default: () => vue_default
});
module.exports = __toCommonJS(vue_exports);
var import_vue = require("vue");
var import_editor = __toESM(require("./tui-image-editor.js"));
var EVENTS = ["addText", "mousedown", "objectActivated", "objectAdded", "objectModified", "objectMoved", "objectRemoved", "objectRotated", "objectScaled", "redoStackChanged", "selectionCleared", "selectionCreated", "textChanged", "textEditing", "undoStackChanged"];
var ImageEditor = (0, import_vue.defineComponent)({
  name: "TuiImageEditor",
  props: { includeUi: { type: Boolean, default: true }, options: { type: Object, default: () => ({}) } },
  emits: EVENTS,
  mounted() {
    const options = { ...(0, import_vue.toRaw)(this.options) };
    if (this.includeUi) options.includeUI = options.includeUI || {};
    else delete options.includeUI;
    this.editorInstance = (0, import_vue.markRaw)(new import_editor.default(this.$refs.tuiImageEditor, options));
    for (const name of EVENTS) this.editorInstance.on(name, (...args) => this.$emit(name, ...args));
  },
  beforeUnmount() {
    if (this.editorInstance) this.editorInstance.destroy();
    this.editorInstance = null;
  },
  methods: {
    getInstance() {
      return this.editorInstance;
    },
    getRootElement() {
      return this.$refs.tuiImageEditor;
    },
    invoke(method, ...args) {
      const editor = this.editorInstance;
      return editor && typeof editor[method] === "function" ? editor[method](...args) : null;
    }
  },
  render() {
    return (0, import_vue.h)("div", { ref: "tuiImageEditor", style: { height: "100%" } });
  }
});
var vue_default = ImageEditor;
