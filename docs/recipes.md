# TOAST UI Image Editor: recipes

Short answers to what people ask most about TOAST UI Image Editor, with code to copy. Every block here runs as it is printed: `npm run recipes` takes the code out of this page and tries it in a browser with version 4.1 of `tui-image-editor-maintained`. What is not marked as new in version 4 ran in the archived version 3.15.3 too.

`editor` is the editor on your page:

```js setup
import ImageEditor from "tui-image-editor";
import "tui-image-editor/dist/tui-image-editor.css";

const editor = new ImageEditor("#editor", {
  includeUI: { loadImage: { path: "/photo.jpg", name: "photo" }, menuBarPosition: "bottom" },
  cssMaxWidth: 900,
  cssMaxHeight: 600,
});
```

In React it is `ref.current.getInstance()`, in Vue `editor.value.getInstance()`.

## Save the picture to your server

Give `onDownload`. The Download button then hands you the finished file in place of saving it on the user's computer. (New in version 4.)

```js options
includeUI: {
  loadImage: { path: "/photo.jpg", name: "photo" },
  onDownload: async ({ blob, imageName }) => {
    const form = new FormData();
    form.append("picture", blob, `${imageName}.png`);
    await fetch("/upload", { method: "POST", body: form });
  },
}
```

From a button of your own, in version 3 as well:

```js
const blob = await (await fetch(editor.toDataURL())).blob();
const form = new FormData();
form.append("picture", blob, "photo.png");
await fetch("/upload", { method: "POST", body: form });
```

If your page has a Content-Security-Policy, `fetch` of a data address needs `data:` in `connect-src`.

## Get the picture as base64, as a JPEG or larger

`toDataURL` gives the whole picture at its own size, with everything that was put on it. The part after the comma is the base64 text.

```js
const png = editor.toDataURL();
const base64 = png.split(",")[1];
const smallFile = editor.toDataURL({ format: "jpeg", quality: 0.8 });
const twiceAsLarge = editor.toDataURL({ multiplier: 2 });
```

## The saved picture is cut off after zooming in

Version 3 saves only the part in view, with the scroll bars of the zoom printed on it. Go back to the whole picture first:

```js zoomed
editor.resetZoom();
const picture = editor.toDataURL();
```

For the Download button, do the same just before its own work starts:

```js zoomed-button
document.querySelector("#editor").addEventListener("click", (event) => {
  if (event.target.closest(".tui-image-editor-download-btn")) editor.resetZoom();
}, true);
```

The maintained version saves the whole picture from 4.2 on, whatever the zoom is, so it needs neither.

## Open another picture from an address

`loadImageFromURL` changes the picture and answers with the old and the new size. Give those to `resizeEditor`, or the new picture is drawn in the space of the old one.

```js
const size = await editor.loadImageFromURL("/other.jpg", "other");
await editor.ui.resizeEditor({ imageSize: size });
editor.clearUndoStack(); // so that Undo does not bring the first picture back
```

## All buttons are gray after loadImageFromURL

The menu waits for the first picture, and it only knows of one that came in through `includeUI.loadImage` or the Load button. If you open the editor empty and load the picture yourself, tell the menu:

```js
const size = await editor.loadImageFromURL("/photo.jpg", "photo");
await editor.ui.resizeEditor({ imageSize: size });
editor.ui.activeMenuEvent();
```

## The picture does not load, or "Tainted canvases may not be exported"

The picture is on another domain and that server does not allow your page to read it. No option in the editor can change this. Either that server sends the header `Access-Control-Allow-Origin` with your address (in a storage bucket that is its CORS setting), or your own server hands the picture on, so that it comes from your domain.

If the header is set and it fails only sometimes, your browser kept an answer from a time when the picture was asked for without CORS, by an ordinary `<img>` for example. A different address asks again:

```js
await editor.loadImageFromURL("/photo.jpg?for=editor", "photo");
```

## The build stops at tui-color-picker.css with "Unexpected token Semicolon"

Next.js 16 and Vite 8 read style sheets strictly, and `tui-color-picker.css` still has three lines for Internet Explorer 7, `*display: inline`. With version 3, import a copy of that file without them:

```sh
sed '/^ *\*display/d' node_modules/tui-color-picker/dist/tui-color-picker.css > src/tui-color-picker.css
```

The maintained version needs no second style sheet, and builds with both from 4.2.1 on.

## Make the editor fit its container

The editor takes the size of the element you give it when it starts. When that element changes later, pass the new size on:

```js
const place = document.querySelector("#editor").parentElement;
const fit = () => editor.ui.resizeEditor({ uiSize: { width: `${place.clientWidth}px`, height: `${place.clientHeight}px` } });
new ResizeObserver(fit).observe(place);
```

`cssMaxWidth` and `cssMaxHeight` decide how large the picture itself is shown.

## Crop to a fixed ratio

Open the crop menu and set the frame. The number is width divided by height: 1 is a square, 16 / 9 a wide picture. The user moves the frame and presses Apply.

```js
editor.ui.changeMenu("crop");
editor.setCropzoneRect(16 / 9);
```

To apply it from code, with the crop menu open:

```js crop
await editor.crop(editor.getCropzoneRect());
editor.stopDrawingMode();
```

## Offer your own crop shapes and sizes

The crop menu shows the shapes you name, in your order. `"1200x630"` keeps the shape of that size. Leave `"free"` out and people can only crop to a shape you gave: the first one stands ready as soon as the menu opens.

The resize menu gets a button for each size. With both numbers the picture is stretched to them, so crop to the same shape first. With one number the other follows. (Both are new in version 4.2.)

```js options
includeUI: {
  loadImage: { path: "/photo.jpg", name: "photo" },
  initMenu: "crop",
  cropRatios: ["1200x630", "1:1", { label: "Banner", ratio: "4:1" }],
  resizeSizes: ["1200x630", { label: "Newsletter", width: 800 }],
}
```

## Crop, turn and flip from code

The numbers are pixels of the picture, counted from its top left corner.

```js
await editor.crop({ left: 100, top: 50, width: 400, height: 300 });
await editor.rotate(90);
await editor.flipX();
```

## Show only some tools and buttons

`menu` lists the tools, in the order you want them. `hide` leaves out buttons of the bar. (`hide` is new in version 4. In version 3 people hid them with CSS.)

```js options
includeUI: {
  loadImage: { path: "/photo.jpg", name: "photo" },
  menu: ["crop", "draw", "text", "redact"],
  initMenu: "crop",
  hide: ["load", "history", "deleteAll"],
}
```

## Change the default color and size of a tool

(New in version 4.)

```js options
includeUI: {
  loadImage: { path: "/photo.jpg", name: "photo" },
  defaults: {
    draw: { color: "#e5484d", width: 6 },
    shape: { stroke: "#0075de", fill: "transparent", strokeWidth: 4 },
    text: { color: "#111111", fontSize: 32, fontFamily: "Georgia" },
  },
}
```

## Add a button of your own

The bar is ordinary HTML. The editor makes it when it starts, so add your button after that.

```js
const button = document.createElement("button");
button.textContent = "Save";
button.addEventListener("click", () => console.log(editor.toDataURL().length));
document.querySelector("#editor .tui-image-editor-header-buttons").append(button);
```

## Add icons of your own

An icon is the path of an SVG, the text in its `d`. Register it once under a name and place it as often as you like. `left` and `top` are its middle.

```js
editor.registerIcons({ check: "M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z" });
await editor.addIcon("check", { fill: "#0a7d33", left: 200, top: 150 });
```

## Put a logo or a watermark on the picture

```js
await editor.addImageObject("/logo.png");
const logo = editor.getObjects().at(-1); // getObjects is new in version 4
await editor.setObjectProperties(logo.id, { left: 90, top: 60, opacity: 0.6 });
```

## Write text on the picture and change it later

```js
const text = await editor.addText("Before", { position: { x: 60, y: 40 }, styles: { fill: "#e5484d", fontSize: 40, fontWeight: "bold" } });
await editor.changeText(text.id, "After");
await editor.changeTextStyle(text.id, { fill: "#0075de", fontFamily: "Georgia" });
```

A web font has to be there before the text is drawn: `await document.fonts.load('40px "Your Font"')` first.

## Know what the user selected

```js
editor.on("objectActivated", ({ id, type }) => {
  if (type === "rect") editor.setObjectPropertiesQuietly(id, { stroke: "#0075de" });
});
```

`setObjectProperties` does the same and can be undone. Inside this event it can be refused with "The executing command state is locked", because the event also comes while the editor is still adding something.

## Warn before unsaved work is lost

```js
window.addEventListener("beforeunload", (event) => {
  if (!editor.isEmptyUndoStack()) event.preventDefault();
});
```

After you saved, `editor.clearUndoStack()` makes it quiet again.

## Make a picture gray, brighter or sharper from code

```js
await editor.applyFilter("Grayscale");
await editor.applyFilter("brightness", { brightness: 0.1 });
await editor.applyFilter("Sharpen");
await editor.removeFilter("Grayscale");
```

## Hide a card number, a name or a face

A `Blur` or `Pixelate` filter changes the whole picture, and a mosaic over short text can be worked back. `redact` paints a new cover that holds nothing of what was under it. (New in version 4.)

```js
await editor.redact({ left: 120, top: 40, width: 300, height: 24 }, "blur"); // or "pixelate", "solid"
```

## Reach the canvas itself

The editor draws with Fabric.js 4.6. Version 4 gives you the same copy, for what the editor has no method for, such as a line between two points:

```js
const canvas = document.querySelector("#editor .lower-canvas"); // the picture as it is on the screen
const line = new ImageEditor.fabric.Line([50, 50, 300, 200], { stroke: "#e5484d", strokeWidth: 6 });
editor._graphics.getCanvas().add(line);
```

`_graphics` is not part of the documented API, in the original either. It is the same in 3.15.3 and 4.1.

## Take the editor away again

In an app with pages, call this when the page with the editor closes. The React and Vue components do it by themselves.

```js
editor.destroy();
```
