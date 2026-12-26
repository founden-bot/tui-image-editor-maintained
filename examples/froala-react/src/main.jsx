import { useState } from "react";
import { createRoot } from "react-dom/client";
import FroalaEditor from "react-froala-wysiwyg";
import "froala-editor/js/plugins/image.min.js";
import "froala-editor/js/third_party/image_tui.min.js";
import "froala-editor/css/froala_editor.pkgd.min.css";
import "froala-editor/css/third_party/image_tui.min.css";
import ImageEditor from "tui-image-editor"; // npm:tui-image-editor-maintained
import "tui-image-editor/dist/tui-image-editor.css";

const config = {
  // Froala's Advanced Edit button opens the editor it finds here, so no script tags are needed.
  tui: { ImageEditor },
  // Your own menu. Without this line Froala asks for icons of version 3.2.2 from another server, which browsers refuse.
  imageTUIOptions: { includeUI: { initMenu: "crop", menuBarPosition: "bottom" } },
  imageUploadURL: "/api/images",
  heightMin: 420,
};

function App() {
  const [text, setText] = useState('<p>Click the picture, then Advanced Edit, the button with the sliders.</p><p><img src="/screenshot.png" style="width: 520px"></p>');
  return (
    <main>
      <h1>Froala's Advanced Edit button in React 19</h1>
      <FroalaEditor tag="textarea" config={config} model={text} onModelChange={setText} />
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
