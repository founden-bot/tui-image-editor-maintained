// Builds dist/: one ES module, one CommonJS and <script> file, their minified twin, the React and Vue parts and the styles.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { build, transform } from "esbuild";
import stylus from "stylus";

const root = import.meta.dirname, src = path.join(root, "src");
const { version } = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
const target = ["es2020", "safari14.1", "chrome90", "firefox90"];
const banner = `/*!
 * tui-image-editor-maintained ${version} | https://snapapp.im/annotate/tui-image-editor
 * Free with its mark, a license key removes it: LICENSE.md
 * Based on TOAST UI Image Editor 3.15.3, (c) 2019 NHN Cloud Corp., MIT. Contains Fabric.js 4.6.0, (c) Printio, MIT.
 */`;

/** Once, or the build stops: a library that changed under us must be looked at again. */
const swap = (text, from, to, times = 1) => {
  const found = text.split(from).length - 1;
  if (found !== times) throw new Error(`expected ${times}, found ${found}: ${from.slice(0, 80)}`);
  return text.split(from).join(to);
};

const sources = {
  name: "sources",
  setup(b) {
    const find = (base) => [base, `${base}.js`, `${base}.ts`, path.join(base, "index.js")].find((file) => existsSync(file) && path.extname(file));
    b.onResolve({ filter: /^@\// }, ({ path: p }) => ({ path: find(path.join(src, "js", p.slice(2))) }));
    b.onResolve({ filter: /^@css\// }, () => ({ path: "css", namespace: "none" }));
    b.onLoad({ filter: /.*/, namespace: "none" }, () => ({ contents: "" }));
    b.onResolve({ filter: /^@svg\// }, ({ path: p }) => ({ path: path.join(src, "svg", p.slice(5)) }));
    b.onLoad({ filter: /\.svg$/ }, ({ path: p }) => ({ contents: readFileSync(p, "utf8").replace(/>\s+</g, "><"), loader: "text" }));
    b.onLoad({ filter: /fabric[\\/]dist[\\/]fabric\.js$/ }, ({ path: p }) => {
      let text = readFileSync(p, "utf8");
      // Writing SVG text is never used by the editor, and it is the part both open advisories on this version are about.
      text = text.replace(/\/\* _TO_SVG_START_ \*\/[\s\S]*?\/\* _TO_SVG_END_ \*\//g, "");
      if (/_TO_SVG_/.test(text)) throw new Error("Fabric's SVG writer was not taken out whole");
      // Its Node half needs jsdom and a canvas compiled for the machine; this bundle only runs in a browser.
      const from = text.indexOf("  // assume we're running under node.js"), to = text.indexOf("}\n", text.indexOf("DOMParser = fabric.window.DOMParser;"));
      if (from < 0 || to < 0) throw new Error("Fabric's Node half was not found");
      return { contents: text.slice(0, from) + text.slice(to) };
    });
    b.onLoad({ filter: /tui-color-picker[\\/]dist[\\/]tui-color-picker\.js$/ }, ({ path: p }) => {
      let text = readFileSync(p, "utf8");
      text = swap(text, "    sendHostname('color-picker', 'UA-129987462-1');\n", "");
      text = swap(text, "var sendHostname = __webpack_require__(37);\n", "");
      const at = text.indexOf("function sendHostname(appName, trackingId) {"), end = text.indexOf("module.exports = sendHostname;", at);
      if (at < 0 || end < 0) throw new Error("the color picker's tracking was not found");
      text = text.slice(0, at) + text.slice(end).replace("module.exports = sendHostname;", "");
      return { contents: text.replace(/ \* imagePing\('https:\/\/www\.google-analytics\.com[\s\S]*?\*\//, " */") };
    });
  },
};

rmSync(path.join(root, "dist"), { recursive: true, force: true });
mkdirSync(path.join(root, "dist/svg"), { recursive: true });
const out = (name, text) => writeFileSync(path.join(root, "dist", name), text);

// The editor itself, as one function that runs only where there is a page: importing the package on a server is safe.
const inner = async (minify) => (await build({
  entryPoints: [path.join(src, "index.js")], bundle: true, write: false, minify, format: "iife", globalName: "bundled", platform: "browser",
  target, legalComments: "none", plugins: [sources], logLevel: "warning",
})).outputFiles[0].text;
const shell = (code) => `var ImageEditor = typeof window === "undefined" || typeof document === "undefined"
  ? class ImageEditor {
      constructor() {
        throw new Error("tui-image-editor needs a page: make the editor in the browser, in an effect (React) or in onMounted (Vue).");
      }
    }
  : (function () {
${code}
      return bundled.default;
    })();
`;
const plain = shell(await inner(false)), small = shell(await inner(true));
const esm = "export default ImageEditor;\nexport { ImageEditor };\n";
const umd = `ImageEditor.default = ImageEditor;
ImageEditor.ImageEditor = ImageEditor;
if (typeof module === "object" && typeof module.exports === "object") module.exports = ImageEditor;
else if (typeof define === "function" && define.amd) define([], function () { return ImageEditor; });
else (globalThis.tui = globalThis.tui || {}).ImageEditor = ImageEditor;
`;
out("tui-image-editor.mjs", `${banner}\n${plain}${esm}`);
out("tui-image-editor.js", `${banner}\n(function () {\n${plain}${umd}})();\n`);
out("tui-image-editor.min.js", `${banner}\n(function () {\n${small}${umd}})();\n`);

// React and Vue: small modules beside the editor, which they load from the file next to them.
for (const name of ["react", "vue"]) for (const [format, ext, main] of [["esm", "mjs", "./tui-image-editor.mjs"], ["cjs", "js", "./tui-image-editor.js"]]) {
  const beside = { name: "beside", setup(b) { b.onResolve({ filter: /^#editor$/ }, () => ({ path: main, external: true })); } };
  const { outputFiles } = await build({ entryPoints: [path.join(src, `${name}.js`)], bundle: true, write: false, format, target, external: ["react", "vue"], plugins: [beside], logLevel: "warning" });
  out(`${name}.${ext}`, `${name === "react" ? '"use client";\n' : ""}${outputFiles[0].text}`);
}

const picker = readFileSync(path.join(path.dirname(import.meta.resolve("tui-color-picker").replace("file://", "")), "tui-color-picker.css"), "utf8");
const own = stylus(readFileSync(path.join(src, "css/index.styl"), "utf8")).set("filename", path.join(src, "css/index.styl")).set("paths", [path.join(src, "css")]).render();
// The color picker's file has lines for Internet Explorer 7 (`*display: inline`) that stop a build in Vite 8 and Next.js 16.
const css = `${picker.replace(/^\/\*[\s\S]*?\*\/\s*/, "").replace(/^\s*\*[a-z-]+:.*\n\s*zoom: 1;\n/gm, "")}\n${own}`;
out("tui-image-editor.css", `${banner}\n${css}`);
out("tui-image-editor.min.css", (await transform(css, { loader: "css", minify: true })).code);
for (const file of readdirSync(path.join(root, "types"))) {
  copyFileSync(path.join(root, "types", file), path.join(root, "dist", file));
  // The same words once more for whoever imports the module form: TypeScript reads each form from its own file.
  if (/^(react|vue)\.d\.ts$/.test(file)) copyFileSync(path.join(root, "types", file), path.join(root, "dist", file.replace(".ts", ".mts")));
}
for (const file of readdirSync(path.join(src, "svg"))) if (file.startsWith("icon-")) copyFileSync(path.join(src, "svg", file), path.join(root, "dist/svg", file));

for (const file of ["tui-image-editor.js", "tui-image-editor.mjs", "tui-image-editor.min.js"]) {
  const text = readFileSync(path.join(root, "dist", file), "utf8");
  for (const word of ["google-analytics", "uicdn.toast", "toSVG", "JSDOM(", "UA-129"]) if (text.includes(word)) throw new Error(`${file} still holds "${word}"`);
}
for (const file of readdirSync(path.join(root, "dist"))) if (/\.(m?js|css)$/.test(file)) { const text = readFileSync(path.join(root, "dist", file)); console.log(file, `${Math.round(text.length / 1024)} KB, ${Math.round(gzipSync(text).length / 1024)} KB gzipped`); }
