import * as React from "react";
import ImageEditorClass from "#editor";

const EVENTS = /^on[A-Z]/;
const eventOf = (prop) => prop[2].toLowerCase() + prop.slice(3);

/**
 * The same component as @toast-ui/react-image-editor: every option of the editor is a prop, every event an `onEventName`
 * prop, and a ref gives getInstance() and getRootElement(). For React 17, 18 and 19, StrictMode included.
 */
export default class ImageEditor extends React.Component {
  constructor(props) {
    super(props);
    this.rootEl = React.createRef();
    this.imageEditorInst = null;
    this.handlers = {};
  }

  componentDidMount() {
    const options = {};
    for (const [name, value] of Object.entries(this.props)) if (!EVENTS.test(name) && !["className", "style", "id"].includes(name)) options[name] = value;
    this.imageEditorInst = new ImageEditorClass(this.rootEl.current, options);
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
    for (const name of Object.keys(this.handlers)) if (!names.includes(name)) this.handlers[name] = () => {};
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
}

export { ImageEditor };
