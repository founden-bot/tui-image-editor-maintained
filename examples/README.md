# Examples

Three small apps you can run as they are, in your browser or on your computer. Each takes the editor under its old name, `tui-image-editor`, as an app that switches does.

| Example | What it shows | Open in the browser |
| --- | --- | --- |
| [`react`](react) | React 19: zoom in, draw, save the whole picture | [StackBlitz](https://stackblitz.com/github/founden-bot/tui-image-editor-maintained/tree/main/examples/react) |
| [`vue`](vue) | Vue 3: the same with the component for Vue | [StackBlitz](https://stackblitz.com/github/founden-bot/tui-image-editor-maintained/tree/main/examples/vue) |
| [`froala-react`](froala-react) | Froala 5 in React 19: its Advanced Edit button opens the editor and uploads what was made | [StackBlitz](https://stackblitz.com/github/founden-bot/tui-image-editor-maintained/tree/main/examples/froala-react) |

```sh
git clone https://github.com/founden-bot/tui-image-editor-maintained
cd tui-image-editor-maintained/examples/react
npm install
npm run dev
```

`npm run build` works too, with Vite 8. The original's `tui-color-picker.css` stops it with "Unexpected token Semicolon".
