# tui-image-editor-maintained

**A maintained successor of [TOAST UI Image Editor](https://github.com/nhn/tui.image-editor)** (`tui-image-editor`), whose repository is archived and whose npm package is marked as no longer supported. The API is the same, so an app that uses version 3 changes one line of its `package.json`. It works with React 17, 18 and 19, with Vue 3 and with server rendering, installs no other packages, and has a redact tool whose blur cannot be worked back.

![The editor with a screenshot open: a card number is blurred, a name is pixelated, and the redact tool is chosen in the menu](https://raw.githubusercontent.com/founden-bot/tui-image-editor-maintained/main/docs/editor.png)

It is free, also in commercial products, with a small SnapApp mark in the editor's window. A [license key](https://snapapp.im/annotate#license), paid once, takes the mark away. Made by [SnapApp](https://snapapp.im), not connected with NHN Cloud.

[Try it in your browser](https://snapapp.im/annotate/tui-image-editor) · [React, Vue and Froala examples](examples) · [What changed](CHANGELOG.md) · [License](#license)

## Replace version 3

In `package.json`, keep the name your code imports and point it here:

```json
"dependencies": {
  "tui-image-editor": "npm:tui-image-editor-maintained@^4"
}
```

Then run your install. Every `import ImageEditor from "tui-image-editor"` and `import "tui-image-editor/dist/tui-image-editor.css"` keeps working. Two lines can go:

- `import "tui-color-picker/dist/tui-color-picker.css"`: the color picker's styles are in the editor's own file now. That old file stops a build in Vite 8 and Next.js 16 ("Unexpected token Semicolon"), and this one does not.
- `fabric` and `tui-color-picker` in your dependencies, if only the editor needed them.

If you use `@toast-ui/react-image-editor` or `@toast-ui/vue-image-editor`, take it out too. Its components are in this package ([React](#react-17-18-and-19), [Vue](#vue-3)), and it brings a copy of the old editor along.

## Start new

```sh
npm install tui-image-editor-maintained
```

```js
import ImageEditor from "tui-image-editor-maintained";
import "tui-image-editor-maintained/dist/tui-image-editor.css";

const editor = new ImageEditor("#editor", {
  includeUI: {
    loadImage: { path: "/photo.jpg", name: "photo" },
    menuBarPosition: "bottom",
  },
  cssMaxWidth: 900,
  cssMaxHeight: 600,
});
```

The element around `#editor` needs a height. Without a build step:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/tui-image-editor-maintained@4/dist/tui-image-editor.min.css">
<script src="https://cdn.jsdelivr.net/npm/tui-image-editor-maintained@4/dist/tui-image-editor.min.js"></script>
<div style="height: 700px"><div id="editor"></div></div>
<script>
  const editor = new tui.ImageEditor("#editor", { includeUI: { loadImage: { path: "/photo.jpg", name: "photo" } } });
</script>
```

## React 17, 18 and 19

The component of `@toast-ui/react-image-editor`, which asks for React 17, is included. Its props, events and `getInstance()` are the same:

```jsx
import ImageEditor from "tui-image-editor/react"; // was: "@toast-ui/react-image-editor"
import "tui-image-editor/dist/tui-image-editor.css";

const ref = useRef(null);

<ImageEditor
  ref={ref}
  includeUI={{ loadImage: { path: "/photo.jpg", name: "photo" }, initMenu: "crop" }}
  cssMaxWidth={900}
  cssMaxHeight={600}
  onObjectAdded={(props) => console.log(props.type)}
/>
// ref.current.getInstance().toDataURL()
```

In Next.js it needs no `dynamic(..., { ssr: false })`: importing the package on a server does nothing, and the editor is made in the browser.

## Vue 3

The component of `@toast-ui/vue-image-editor`, which is for Vue 2, with the same props and `invoke()`:

```vue
<script setup>
import { ref } from "vue";
import ImageEditor from "tui-image-editor/vue";
import "tui-image-editor/dist/tui-image-editor.css";

const editor = ref();
const options = { includeUI: { loadImage: { path: "/photo.jpg", name: "photo" } }, cssMaxWidth: 900, cssMaxHeight: 600 };
</script>

<template>
  <ImageEditor ref="editor" :options="options" @object-added="(props) => console.log(props.type)" />
</template>
<!-- editor.value.invoke("toDataURL") -->
```

## GrapesJS

`grapesjs-tui-image-editor` loads the editor from the original maker's server. Keep the plugin and give it these two files instead, or your own copy of them:

```js
import tuiPlugin from "grapesjs-tui-image-editor";

const files = "https://cdn.jsdelivr.net/npm/tui-image-editor-maintained@4/dist";
grapesjs.init({
  container: "#gjs",
  plugins: [(editor) => tuiPlugin(editor, {
    script: [`${files}/tui-image-editor.min.js`],
    style: [`${files}/tui-image-editor.min.css`],
  })],
});
```

A license key goes in its `config`: `config: { licenseKey: "..." }`.

## Froala

Froala's Advanced Edit button (its plugin `imageTUI`) opens this editor when you load these two files before Froala, in place of Fabric.js, tui-code-snippet, tui-color-picker and tui-image-editor 3.2.2:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/tui-image-editor-maintained@4/dist/tui-image-editor.min.css">
<script src="https://cdn.jsdelivr.net/npm/tui-image-editor-maintained@4/dist/tui-image-editor.min.js"></script>
```

With imports, as in React, Angular and Vue, give it in Froala's option `tui`. Your `imageTUIOptions` stay as they are, `licenseKey` goes there, and so does [the language](#languages):

```js
import ImageEditor from "tui-image-editor";
import "tui-image-editor/dist/tui-image-editor.css";

const config = { tui: { ImageEditor }, imageTUIOptions: { includeUI: { initMenu: "redact", menuBarPosition: "bottom", language: "de" } } };
```

Tried with Froala 5.6.1, in React 19, Angular 22 and Vue 3. If Froala says "ImageTUI plugin is not enabled", add `"imageTUI"` to your `pluginsEnabled` list. [More about it](https://snapapp.im/annotate/froala)

## Redact

The menu has a new tool, **Redact**, with Blur, Pixelate and Black. Your users drag over a card number, an address or a face. From code:

```js
await editor.redact({ left: 120, top: 40, width: 300, height: 24 }, "blur"); // or "pixelate", "solid"
```

An ordinary blur or mosaic is worked out from the pixels under it, and short text can be worked back from it by trying every possibility. The covers here are painted new, from two colors of the area and random numbers. Nothing else of what stood there is in the exported picture.

## Languages

One option puts every word of the editor in another language. Version 3 is in English until you write a list of your own.

```js
includeUI: { language: "de" } // or "auto", for the language in your page's <html lang>
```

Ready are Arabic (`ar`), Chinese (`zh-Hans`, `zh-Hant`), Czech (`cs`), Danish (`da`), Dutch (`nl`), English (`en`), Finnish (`fi`), French (`fr`), German (`de`), Hebrew (`he`), Hungarian (`hu`), Italian (`it`), Japanese (`ja`), Korean (`ko`), Norwegian (`nb`), Polish (`pl`), Portuguese (`pt`, `pt-BR`), Russian (`ru`), Spanish (`es`), Swedish (`sv`), Turkish (`tr`) and Ukrainian (`uk`). `de-AT` reads `de`, and a language that is not here reads English.

A list in `includeUI.locale` still works as in version 3, for a language of your own or to change a word: `{ language: "nl", locale: { Crop: "Knippen" } }`.

## What version 4 adds

| Option or method | What it does |
| --- | --- |
| `includeUI.language` | The language of the editor's words, or `"auto"` for your page's (4.1) |
| `includeUI.defaults` | What each tool starts with: `{ draw: { color, width }, shape: { stroke, fill, strokeWidth }, icon: { color }, text: { color, fontSize, fontFamily }, redact: { style } }` |
| `includeUI.cropRatios` | The crop shapes to offer, such as `["free", "1:1", "1200x630", { label: "Banner", ratio: "4:1" }]`. Without `"free"` the first one stands ready and no other shape is possible (4.2) |
| `includeUI.resizeSizes` | Sizes to choose from in the resize menu, such as `["1200x630", { label: "Newsletter", width: 800 }]`. With one number the other follows (4.2) |
| `includeUI.hide` | Buttons to leave out: `"load"`, `"download"`, `"zoomIn"`, `"zoomOut"`, `"hand"`, `"history"`, `"undo"`, `"redo"`, `"reset"`, `"delete"`, `"deleteAll"` |
| `includeUI.onDownload` | A function that gets `{ blob, dataURL, imageName }` when Download is pressed, to upload the picture in place of saving it |
| `licenseKey` | Takes the SnapApp mark away |
| `redact(rect, style)` | Covers an area |
| `getObjects()` | Everything that was put on the picture |
| `objectRemoved` | An event, with the properties of the removed object |
| `ImageEditor.fabric` | The Fabric.js 4.6 inside the editor, for pages that draw on its canvas |

Everything else is as in version 3, and [its API reference](https://nhn.github.io/tui.image-editor/latest/) still describes it.

**How do I …?** The [recipes](https://github.com/founden-bot/tui-image-editor-maintained/blob/main/docs/recipes.md) answer what people ask most, with code that was run as it is printed: save to a server, open a picture from an address, gray buttons, CORS, a fixed crop ratio, your own buttons and icons, a watermark, the size of the container.

## Security and privacy

- **No dependencies.** Installing `tui-image-editor@3.15.3` brings 163 packages, in which `npm audit` finds 12 known vulnerabilities, 3 of them critical (26 December 2026). Ten of the 12 are in optional packages that only a server uses. This package brings itself only.
- **Fabric.js 4.6.0 is inside**, because the editor is written for it, and `npm audit` cannot see that. The two published advisories on it, [GHSA-hfvx-25r5-qc3w](https://github.com/advisories/GHSA-hfvx-25r5-qc3w) and [GHSA-w22m-hvvm-xmwx](https://github.com/advisories/GHSA-w22m-hvvm-xmwx), are about its SVG writer. The editor never used that part and it is taken out of the bundle. In `tui-image-editor@3.15.3` it is still there, also when you force a newer `fabric` with `overrides`: the old one is built into its file. [How to check, and the test](https://github.com/founden-bot/tui-image-editor-maintained/tree/main/research/fabric-advisories).
- **No tracking.** Version 3 and its color picker told Google Analytics the name of your site unless you turned it off. That code is gone.
- **Nothing from other servers.** Version 3 loaded its logo from one. The license key is checked in the browser, against a public key.

## Tested

`npm test` runs every browser at once: shapes, text, undo, filters, crop, covers measured against the picture under them, typing in the page's own fields, sliders, downloads, removal while the picture still loads, React in StrictMode and Vue 3, in Chromium, Firefox and WebKit, the engine of Safari.

## License

[Our license](LICENSE.md), with the MIT notices of TOAST UI Image Editor and Fabric.js. In short: free in any website or app as long as the SnapApp mark in the editor's window stays. A license key takes it away and is paid once:

- **One product:** $199.
- **All your products,** client work included: $499.
- **Tools for developers,** inside something other developers build with: $1,490.

The same key also works in [SnapApp Annotate](https://github.com/founden-bot/snapapp-annotate), our small screenshot editor, and its plugins. 30 days to change your mind. [Get a license](https://snapapp.im/annotate#license)

Without `includeUI` the editor has no window of its own, and no mark. If you want the original as it was, `tui-image-editor@3.15.3` is still on npm under the MIT license.

A question or a bug: [open an issue](https://github.com/founden-bot/tui-image-editor-maintained/issues) or write to hello@snapapp.im.

## Partner & Agency Program (30% Commission)

Migrating client apps off archived TOAST UI Image Editor? Earn **30%** on every referred SnapApp Annotate license (**$59.70** One Product / **$149.70** Studio / **$447** Tools for Developers; 60-day cookie, instant self-serve link) at [snapapp.im/creators](https://snapapp.im/creators?utm_source=github&utm_medium=readme&utm_campaign=tui-partner).
