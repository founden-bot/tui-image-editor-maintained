# Changes

## 4.2.1 (26 December 2026)

- Building an app with Vite 8 or Next.js 16 works. The color picker's styles have lines for Internet Explorer 7 (`*display: inline`), and both stopped at them with "Unexpected token Semicolon". Version 3 has this fault too, in `tui-color-picker.css`.
- New: [examples](examples) in React 19, Vue 3 and Froala that open in your browser.

## 4.2.0 (26 December 2026)

**Repaired, and wrong in version 3 as well**

- Saving while zoomed in saves the whole picture. It saved only the part in view, with the scroll bars printed on it.
- Cropping, turning, redacting and opening another picture while zoomed in give the right size and place. Pulling the crop frame by a corner works while zoomed too (#619, #718, #724, #895).
- Choosing a crop shape works again after zooming with the crop menu open.
- Handles and frames keep their size on the screen on large pictures. On a photo of 6000 pixels they were dots of two pixels (#878).
- Cropping from code stands in the history. Undoing it and doing something else ended in an error.
- `getObjects()` and `objectRemoved` leave the zoom's scroll bars out.

**New**

- `includeUI.cropRatios`: your own crop shapes, in your order (#125, #567, #761, #923). Leave `"free"` out and people can only crop to a shape you gave (#248).
- `includeUI.resizeSizes`: sizes to choose from in the resize menu (#690).

## 4.1.1 (26 December 2026)

- `includeUI.defaults.shape` works: the color, the fill and the width you give are what the shape tool starts with. In 4.0.0 and 4.1.0 they were ignored.
- Cropping from code with `setCropzoneRect` and `crop` no longer stops with an error when another menu than Crop is open. Version 3 has this fault too.
- New: [recipes](docs/recipes.md), short answers to what people ask most, each one run as printed by `npm run recipes`.

## 4.1.0 (26 December 2026)

- `includeUI.language`: the whole editor in 23 more languages with one option, or `"auto"` for the language of your page. `includeUI.locale` works as before and comes first (#110, #369).
- The words that could not be translated now can: the blend modes, Opacity, and what the history says (#203, #885).
- Long words get the room they need: the round buttons grow with their text, and the filters no longer run into each other.
- "Zoom in", "Zoom out" and "Delete all" are written as words.

## 4.0.0 (26 December 2026)

The first version after TOAST UI Image Editor 3.15.3. The API is the same. The numbers are issues in [the original's list](https://github.com/nhn/tui.image-editor/issues).

**Works where it did not**

- React 18 and 19, StrictMode included: `tui-image-editor/react`. Taking the editor off the page while its picture still loads no longer throws (#893).
- Vue 3: `tui-image-editor/vue`.
- Importing on a server (Next.js, Nuxt) no longer fails on a missing `window`.
- Sliders follow a finger on iPad and phones (#365, #915).

**Repaired**

- Space and Backspace in the page's own fields stay in those fields. They moved the picture or deleted the chosen object (#556, #560, #865).
- Download saves a file without FileSaver.js. It opened an empty window.
- Choosing a shape, text or icon that code added no longer throws when its tool is not in the menu.
- Taking the editor away also takes its styles and its listeners.
- An object that a page changes no longer changes the shape tool of every other editor on the page.

**New**

- Redact: Blur, Pixelate and Black, whose result holds nothing of what they cover. Also `redact(rect, style)`.
- `includeUI.defaults` for colors, sizes and the font (#62, #258, #787), `includeUI.hide` (#165, #591), `includeUI.onDownload`.
- `getObjects()` and the event `objectRemoved` (#621).
- Types for all of it, for both module forms.

**Gone**

- All 162 packages that came along. Fabric.js, the color picker and the helpers are inside the bundle.
- The part of Fabric.js that writes SVG, which its two published advisories are about.
- The visit counter of TOAST UI and of its color picker. `usageStatistics` is accepted and does nothing.
- The TOAST UI logo that loaded from another server. `common.bi.image` still shows yours.
- Internet Explorer.
