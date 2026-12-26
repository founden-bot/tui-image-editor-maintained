# The two Fabric.js advisories in tui-image-editor

`tui-image-editor@3.15.3` has Fabric 4.6.0 built into its own published file. Forcing a newer `fabric` with `overrides` makes `npm audit` report nothing and leaves that copy where it is.

Measured on 26 December 2026 with [check.mjs](check.mjs), in Chromium. `npm audit` was run with `--omit=optional`.

| Setup | npm audit | SVG writer |
| --- | --- | --- |
| 3.15.3 as it is | 2 | affected |
| `fabric` forced to 5.5.2 | 2 | affected |
| `fabric` forced to 7.4.0 | 0 | affected |
| `fabric-pure-browser` in its place | 0 | affected |
| `@brezel/tui-image-editor` 4 (Fabric 7.4.0) | 0 | escapes markup |
| `tui-image-editor-maintained` 4 | 0 | not in the file |

In every setup all 12 editing steps worked and the editor itself never called the SVG writer. An app is exposed only when its own code calls `toSVG` on the editor's canvas and shows the result. The advisories: [CVE-2026-27013](https://github.com/advisories/GHSA-hfvx-25r5-qc3w) and [CVE-2026-44311](https://github.com/advisories/GHSA-w22m-hvvm-xmwx).

Which Fabric is in your copy:

```sh
grep -o 'version: "4[0-9.]*"' node_modules/tui-image-editor/dist/tui-image-editor.js
```

Staying on 3.15.3? This switches the writer off for every editor on the page. Run it once, after the first picture has loaded:

```js
const canvas = editor._graphics.getCanvas();

for (const start of [canvas, canvas.backgroundImage]) {
  for (let p = start; (p = Object.getPrototypeOf(p)); ) {
    if (Object.hasOwn(p, "toSVG")) {
      p.toSVG = () => { throw new Error("SVG export is switched off"); };
    }
  }
}
```

Run the test yourself:

```sh
npm i esbuild playwright && npx playwright install chromium && node check.mjs
```

The explanation, with every way out, the free ones too: https://snapapp.im/blog/toast-ui-image-editor-fabric-security-alert
