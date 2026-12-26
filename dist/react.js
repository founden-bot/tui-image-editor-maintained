"use client";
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

// src/react.js
var react_exports = {};
__export(react_exports, {
  ImageEditor: () => ImageEditor,
  default: () => ImageEditor
});
module.exports = __toCommonJS(react_exports);
var React = __toESM(require("react"));
var import_editor = __toESM(require("./tui-image-editor.js"));
var EVENTS = /^on[A-Z]/;
var eventOf = (prop) => prop[2].toLowerCase() + prop.slice(3);
var ImageEditor = class extends React.Component {
  constructor(props) {
    super(props);
    this.rootEl = React.createRef();
    this.imageEditorInst = null;
    this.handlers = {};
  }
  componentDidMount() {
    const options = {};
    for (const [name, value] of Object.entries(this.props)) if (!EVENTS.test(name) && !["className", "style", "id"].includes(name)) options[name] = value;
    this.imageEditorInst = new import_editor.default(this.rootEl.current, options);
    this.listen(this.props);
  }
  componentDidUpdate() {
    this.listen(this.props);
  }
  componentWillUnmount() {
    const editor = this.imageEditorInst;
    this.imageEditorInst = null;
    this.handlers = {};
    if (editor) editor.destroy();
  }
  /** Handlers may be new functions at every render: the editor keeps one listener each, which calls the latest. */
  listen(props) {
    const names = Object.keys(props).filter((name) => EVENTS.test(name) && typeof props[name] === "function");
    for (const name of names) {
      if (!this.handlers[name]) this.imageEditorInst.on(eventOf(name), (...args) => this.handlers[name] && this.handlers[name](...args));
      this.handlers[name] = props[name];
    }
    for (const name of Object.keys(this.handlers)) if (!names.includes(name)) this.handlers[name] = () => {
    };
  }
  getInstance() {
    return this.imageEditorInst;
  }
  getRootElement() {
    return this.rootEl.current;
  }
  render() {
    const { className, style, id } = this.props;
    return React.createElement("div", { ref: this.rootEl, className, style: { height: "100%", ...style }, id });
  }
};
