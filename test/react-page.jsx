import { StrictMode, createRef, useState } from "react";
import { createRoot } from "react-dom/client";
import ImageEditor from "tui-image-editor/react";

const ref = createRef();
window.heard = [];
function Page() {
  const [word, setWord] = useState("first");
  window.rerender = () => setWord("second");
  return <ImageEditor ref={ref} className="mine" includeUI={{ loadImage: { path: "/slow.png", name: "x" }, initMenu: "filter" }} cssMaxWidth={600} cssMaxHeight={400} usageStatistics={false} onObjectAdded={(props) => window.heard.push(`${word}:${props.type}`)} />;
}
const root = createRoot(document.getElementById("e"));
root.render(<StrictMode><Page /></StrictMode>);
window.ready = () => ref.current?.getInstance()?.ui._initMenuEvent;
window.instance = () => ref.current.getInstance();
window.root = () => ref.current.getRootElement();
window.unmount = () => root.unmount();
