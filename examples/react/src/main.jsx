import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import ImageEditor from "tui-image-editor/react"; // was: "@toast-ui/react-image-editor"
import "tui-image-editor/dist/tui-image-editor.css";

const includeUI = {
  loadImage: { path: "/screenshot.png", name: "screenshot" },
  menuBarPosition: "bottom",
  uiSize: { width: "100%", height: "640px" },
};

function App() {
  const editor = useRef(null);
  const [saved, setSaved] = useState("");

  // Zoom in first (the magnifier at the top), then save: the whole picture comes back.
  // tui-image-editor 3.15 returned only the part in view, with its scroll bars drawn on it.
  const save = () => setSaved(editor.current.getInstance().toDataURL());

  return (
    <main>
      <h1>TOAST UI Image Editor in React 19</h1>
      <p>Zoom in, draw something, then save. The picture below is what your app gets.</p>
      <ImageEditor ref={editor} includeUI={includeUI} cssMaxWidth={900} cssMaxHeight={520} />
      <p><button type="button" onClick={save}>Save</button></p>
      {saved && <img src={saved} alt="The saved picture" />}
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
