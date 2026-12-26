// Takes every piece of code out of docs/recipes.md and runs it as printed: node test/recipes.mjs
import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const root = path.join(import.meta.dirname, ".."), dist = path.join(root, "dist");
const parts = readFileSync(path.join(root, "docs/recipes.md"), "utf8").split(/^## /m).slice(1).flatMap((part) => {
  const title = part.slice(0, part.indexOf("\n"));
  return [...part.matchAll(/^```js ?(\w*)\n([\s\S]*?)^```/gm)].map(([, kind, code]) => ({ title, kind, code }));
});
/** What has to be true once the code of a recipe ran. A recipe without a line here fails the test. */
const checks = {
  "Save the picture to your server": async (page, uploads, kind) => { if (kind) await page.locator(".tui-image-editor-header .tui-image-editor-download-btn").click(); await page.waitForTimeout(500); return uploads.length === 1 && uploads[0] > 3000; },
  "Get the picture as base64, as a JPEG or larger": (page) => page.evaluate(async () => { const size = async (url) => { const i = new Image(); i.src = url; await i.decode(); return `${i.width}x${i.height}`; }; return (await size(window.out.png)) === "800x500" && (await size(window.out.twiceAsLarge)) === "1600x1000" && window.out.smallFile.startsWith("data:image/jpeg") && atob(window.out.base64).length > 1000; }),
  "The saved picture is cut off after zooming in": async (page, _, kind) => { await page.evaluate(() => { const i = new Image(); i.src = "/photo.jpg"; return i.decode().then(() => { window.photo = i; }); }); if (kind === "zoomed-button") { await page.evaluate(() => window.editor.zoom({ x: 500, y: 300, zoomLevel: 3 })); const download = page.waitForEvent("download", { timeout: 5000 }); await page.locator(".tui-image-editor-header .tui-image-editor-download-btn").click(); const file = await (await download).path(); await page.evaluate((data) => { window.out = { picture: `data:image/png;base64,${data}` }; }, readFileSync(file).toString("base64")); } return page.evaluate(async () => { const px = (i) => { const c = document.createElement("canvas"); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext("2d"); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; }; const i = new Image(); i.src = window.out.picture; await i.decode(); const a = px(i), b = px(window.photo); return a.length === b.length && a.every((v, n) => Math.abs(v - b[n]) < 3); }); },
  "Open another picture from an address": (page) => page.evaluate(() => { const c = document.querySelector("#editor .lower-canvas"), box = c.getBoundingClientRect(); return window.editor.getImageName() === "other" && c.width === 300 && Math.abs(box.width / box.height - 300 / 600) < 0.02 && window.editor.isEmptyUndoStack(); }),
  "All buttons are gray after loadImageFromURL": async (page) => { await page.locator(".tie-btn-crop").click(); return page.evaluate(() => window.editor.getDrawingMode() === "CROPPER"); },
  "The picture does not load, or \"Tainted canvases may not be exported\"": (page) => page.evaluate(() => window.editor.toDataURL().length > 1000),
  "Make the editor fit its container": async (page) => { await page.evaluate(() => { document.querySelector("#editor").parentElement.style.width = "640px"; }); await page.waitForTimeout(400); return page.evaluate(() => Math.abs(document.querySelector("#editor").getBoundingClientRect().width - 640) < 2); },
  "Crop to a fixed ratio": async (page, _, kind) => { if (!kind) await page.locator(".tie-crop-button .apply").click(); await page.waitForTimeout(400); return page.evaluate(() => { const { width, height } = document.querySelector("#editor .lower-canvas"); return height < 500 && Math.abs(width / height - 16 / 9) < 0.02; }); },
  "Offer your own crop shapes and sizes": async (page) => { await page.locator(".tie-crop-button .apply").click(); await page.waitForTimeout(400); await page.locator(".tie-btn-resize").click(); await page.locator(".tie-resize-preset-button .preset").first().click(); await page.locator(".tie-resize-button .apply").click(); await page.waitForTimeout(400); return page.evaluate(() => { const { width, height } = document.querySelector("#editor .lower-canvas"); return document.querySelectorAll(".tie-crop-preset-button .preset").length === 3 && width === 1200 && height === 630; }); },
  "Crop, turn and flip from code": (page) => page.evaluate(() => { const c = document.querySelector("#editor .lower-canvas"); return c.width === 300 && c.height === 400; }),
  "Show only some tools and buttons": (page) => page.evaluate(() => { const seen = (s) => [...document.querySelectorAll(s)].some((e) => e.offsetWidth); return seen(".tie-btn-crop") && seen(".tie-btn-redact") && seen(".tie-btn-undo") && !seen(".tie-btn-filter") && !seen(".tie-btn-history") && !seen(".tie-btn-deleteAll") && !seen(".tui-image-editor-load-btn"); }),
  "Change the default color and size of a tool": async (page) => { await page.locator(".tie-btn-shape").click(); await page.locator(".tie-shape-button .rect").click(); const b = await page.locator("#editor .upper-canvas").boundingBox(); await page.mouse.move(b.x + 80, b.y + 80); await page.mouse.down(); await page.mouse.move(b.x + 200, b.y + 160, { steps: 5 }); await page.mouse.up(); return page.evaluate(() => { const o = window.editor.getObjects()[0]; return o.type === "rect" && o.stroke === "#0075de" && o.strokeWidth === 4; }); },
  "Add a button of your own": async (page) => { const said = page.waitForEvent("console", { timeout: 3000 }); await page.getByRole("button", { name: "Save", exact: true }).click(); return Number((await said).text()) > 1000; },
  "Add icons of your own": (page) => page.evaluate(() => { const o = window.editor.getObjects()[0]; return o.type === "icon" && o.fill === "#0a7d33" && Math.round(o.left) === 200 && Math.round(o.top) === 150; }),
  "Put a logo or a watermark on the picture": (page) => page.evaluate(() => { const o = window.editor.getObjects(); return o.length === 1 && o[0].opacity === 0.6 && Math.round(o[0].left) === 90; }),
  "Write text on the picture and change it later": (page) => page.evaluate(() => { const o = window.editor.getObjects()[0]; return o.text === "After" && o.fill === "#0075de" && o.fontFamily === "Georgia"; }),
  "Know what the user selected": async (page) => { await page.evaluate(() => window.editor.addShape("rect", { width: 90, height: 60, left: 200, top: 200, stroke: "#000", fill: "#fff" }).then(() => window.editor.discardSelection())); const b = await page.locator("#editor .upper-canvas").boundingBox(); await page.mouse.click(b.x + b.width / 4, b.y + b.height * 0.4); await page.waitForTimeout(150); return page.evaluate(() => window.editor.getObjects()[0].stroke === "#0075de"); },
  "Warn before unsaved work is lost": (page) => page.evaluate(async () => { const asks = () => { const e = new Event("beforeunload", { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; }; window.editor.clearUndoStack(); const before = asks(); await window.editor.addText("x"); const after = asks(); window.editor.clearUndoStack(); return !before && after && !asks(); }),
  "Make a picture gray, brighter or sharper from code": (page) => page.evaluate(() => !window.editor.hasFilter("Grayscale") && window.editor.hasFilter("brightness") && window.editor.hasFilter("Sharpen")),
  "Hide a card number, a name or a face": (page) => page.evaluate(() => window.editor.getObjects().length === 1),
  "Reach the canvas itself": (page) => page.evaluate(async () => { const i = new Image(); i.src = window.editor.toDataURL(); await i.decode(); const c = document.createElement("canvas"); c.width = 800; c.height = 500; const x = c.getContext("2d"); x.drawImage(i, 0, 0); const [r, g, b] = x.getImageData(175, 125, 1, 1).data; return r > 200 && g < 110 && b < 120; }),
  "Take the editor away again": (page) => page.evaluate(() => document.querySelector("#editor").children.length === 0),
};

const uploads = new Map(), picture = `<script>window.make=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");x.fillStyle="#dbe7f5";x.fillRect(0,0,w,h);x.fillStyle="#135";for(let i=0;i<w;i+=40)x.fillRect(i,h/2,20,60);return c.toDataURL()}</script>`;
const files = {};
const server = createServer((request, response) => {
  const url = request.url.split("?")[0], id = (request.headers.referer ?? "").split("?")[1];
  if (url === "/upload") { let size = 0; request.on("data", (d) => { size += d.length; }); request.on("end", () => { uploads.set(id, [...(uploads.get(id) ?? []), size]); response.end("ok"); }); return; }
  if (files[url]) { response.setHeader("content-type", "image/png"); return void response.end(files[url]); }
  if (url.startsWith("/dist/") && existsSync(path.join(dist, url.slice(6)))) { response.setHeader("content-type", url.endsWith(".css") ? "text/css" : "text/javascript"); return void response.end(readFileSync(path.join(dist, url.slice(6)))); }
  if (url !== "/") { response.statusCode = 404; return void response.end(); }
  response.setHeader("content-type", "text/html");
  response.end(`<!doctype html><meta charset="utf-8"><title>recipe</title><link rel="stylesheet" href="/dist/tui-image-editor.css"><div style="height:700px"><div id="editor"></div></div>${picture}<script src="/dist/tui-image-editor.min.js"></script>`);
});
await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
const home = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch(), context = await browser.newContext({ viewport: { width: 1200, height: 800 } });
{ const page = await context.newPage(); await page.goto(home); for (const [name, w, h] of [["/photo.jpg", 800, 500], ["/other.jpg", 300, 600], ["/logo.png", 120, 60]]) files[name] = Buffer.from((await page.evaluate(([a, b]) => window.make(a, b), [w, h])).split(",")[1], "base64"); await page.close(); }

let failed = 0;
const work = parts.map((part, number) => ({ ...part, number })), one = async ({ title, kind, code, number }) => {
  const page = await context.newPage(), errors = []; page.setDefaultTimeout(6000); page.on("pageerror", (e) => errors.push(e.message));
  try {
    await page.goto(`${home}/?${number}`);
    await page.evaluate(async ([kind, code, empty]) => {
      const ImageEditor = window.ImageEditor = window.tui.ImageEditor, basics = { cssMaxWidth: 900, cssMaxHeight: 600 };
      const options = kind === "options" ? new Function(`return { ${code} }`)() : { includeUI: { ...(empty ? {} : { loadImage: { path: "/photo.jpg", name: "photo" } }), menuBarPosition: "bottom" } };
      const editor = window.editor = new ImageEditor("#editor", { ...options, ...basics });
      if (!empty) for (let at = Date.now(); !editor.ui._initMenuEvent;) { if (Date.now() - at > 5000) throw new Error("no picture"); await new Promise((r) => setTimeout(r, 20)); }
      if (kind === "options") return;
      const names = [...code.matchAll(/^const (\w+)/gm)].map((m) => m[1]);
      if (kind === "zoomed") editor.zoom({ x: 500, y: 300, zoomLevel: 3 });
      if (kind === "crop") { editor.ui.changeMenu("crop"); editor.setCropzoneRect(16 / 9); }
      window.out = await new (async () => {}).constructor("editor", "ImageEditor", `${code}\nreturn { ${names.join(", ")} };`)(editor, ImageEditor);
    }, [kind, code, title.startsWith("All buttons are gray")]);
    if (!checks[title]) throw new Error("no check for this recipe");
    if (!(await checks[title](page, uploads.get(String(number)) ?? [], kind))) { await page.waitForTimeout(400); if (!(await checks[title](page, uploads.get(String(number)) ?? [], ""))) throw new Error("ran, but did not do what it says"); }
    if (errors.length) throw new Error(errors[0]);
  } catch (error) { failed += 1; if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/recipe-${number}.png` }).catch(() => {}); console.log(`FAIL ${title}\n     ${String(error.message).split("\n").slice(0, 3).join("\n     ")}`); }
  await page.close();
};
for (let i = 0; i < work.length; i += 6) await Promise.all(work.slice(i, i + 6).map(one));
await browser.close(); server.close();
console.log(`${work.length - failed} of ${work.length} recipes do what they say`);
process.exit(failed ? 1 : 0);
