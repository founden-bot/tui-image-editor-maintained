// The whole test: node test/run.mjs [chromium|firefox|webkit ...]. Every browser runs at the same time.
import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { build } from "esbuild";
import { transform } from "lightningcss";
import * as playwright from "playwright";

const root = path.join(import.meta.dirname, ".."), dist = path.join(root, "dist");
const names = process.argv.slice(2).length ? process.argv.slice(2) : ["chromium", "firefox", "webkit"];
const bundle = async (file) => (await build({
  stdin: { contents: readFileSync(path.join(import.meta.dirname, file), "utf8"), resolveDir: import.meta.dirname, loader: "jsx" }, bundle: true, write: false, format: "iife", jsx: "automatic",
  define: { "process.env.NODE_ENV": '"development"', __VUE_OPTIONS_API__: "true", __VUE_PROD_DEVTOOLS__: "false", __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: "false" },
  alias: { "tui-image-editor/react": path.join(dist, "react.mjs"), "tui-image-editor/vue": path.join(dist, "vue.mjs"), ...(process.env.REACT ? { react: path.join(process.env.REACT, "node_modules/react"), "react-dom": path.join(process.env.REACT, "node_modules/react-dom") } : {}) }, logLevel: "error",
})).outputFiles[0].text;
const scripts = { "/react.js": await bundle("react-page.jsx"), "/vue.js": await bundle("vue-page.js") };

const head = '<!doctype html><meta charset="utf-8"><title>test</title><style>html,body{margin:0}#place{height:760px}</style><link rel="stylesheet" href="/dist/tui-image-editor.css"><input id="field"><button id="press">Press</button><div id="place"><div id="e"></div></div>';
const server = createServer((request, response) => {
  const url = request.url.split("?")[0], type = (value) => response.setHeader("content-type", value);
  if (url === "/slow.png") return void setTimeout(() => response.end(readFileSync(path.join(import.meta.dirname, "slow.png"))), 400);
  if (scripts[url]) return type("text/javascript"), response.end(scripts[url]);
  if (url.startsWith("/dist/")) { const file = path.join(dist, url.slice(6)); if (existsSync(file)) return type(url.endsWith(".css") ? "text/css" : "text/javascript"), response.end(readFileSync(file)); }
  if (["/", "/react", "/vue"].includes(url)) return type("text/html"), response.end(head + (url === "/" ? '<script src="/dist/tui-image-editor.min.js"></script>' : `<script src="${url}.js"></script>`));
  response.statusCode = 404;
  response.end();
});
await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
const home = `http://127.0.0.1:${server.address().port}`;

let failed = 0, passed = 0;
// Vite 8 and Next.js 16 read every style sheet with Lightning CSS, which stops at anything that is not CSS.
for (const file of ["tui-image-editor.css", "tui-image-editor.min.css"]) {
  try { transform({ filename: file, code: readFileSync(path.join(dist, file)), minify: true }); passed++; }
  catch (error) { failed++; console.log(`FAILED ${file} in Lightning CSS: ${error.message}`); }
}
const env = { ...process.env, MOZ_DISABLE_CONTENT_SANDBOX: "1", MOZ_DISABLE_GMP_SANDBOX: "1", MOZ_DISABLE_RDD_SANDBOX: "1", MOZ_DISABLE_SOCKET_PROCESS_SANDBOX: "1", MOZ_DISABLE_UTILITY_SANDBOX: "1" };

await Promise.all(names.map(async (name) => {
  const browser = await playwright[name].launch({ env });
  const context = await browser.newContext({ viewport: { width: 1200, height: 860 }, acceptDownloads: true, hasTouch: name === "chromium" });
  const test = async (what, address, run) => {
    const page = await context.newPage(), errors = [], outside = [];
    page.setDefaultTimeout(7000);
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => { if (message.type() === "error" && !/favicon/.test(message.text() + message.location().url)) errors.push(message.text()); });
    page.on("request", (request) => { if (/^https?:/.test(request.url()) && !request.url().startsWith(home)) outside.push(request.url()); });
    try {
      await page.goto(home + address);
      await run(page);
      if (errors.length) throw new Error(`errors on the page: ${errors.slice(0, 3).join(" | ")}`);
      if (outside.length) throw new Error(`asked another server: ${outside[0]}`);
      passed += 1;
    } catch (error) {
      failed += 1;
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}-${what.slice(0, 12).replace(/\W/g, "-")}.png` }).catch(() => {});
      console.log(`FAIL ${name}: ${what}\n     ${String(error.message).split("\n").slice(0, 4).join("\n     ")}`);
    }
    await page.close();
  };
  const is = (what, got, wanted) => { if (JSON.stringify(got) !== JSON.stringify(wanted)) throw new Error(`${what}: ${JSON.stringify(got)}, wanted ${JSON.stringify(wanted)}`); };
  // The image slides into its place in 0.3 s: the place is read once it stands still.
  const place = async (page) => { for (let last = ""; ;) { const box = await page.locator(".upper-canvas").boundingBox(), now = JSON.stringify(box); if (now === last) return box; last = now; await page.waitForTimeout(120); } };
  // A picture with fine stripes: whatever survives of them under a cover can be measured.
  const start = (page, options = {}) => page.evaluate(async (more) => {
    const picture = document.createElement("canvas");
    picture.width = 800; picture.height = 500;
    const c = picture.getContext("2d");
    c.fillStyle = "#fff"; c.fillRect(0, 0, 800, 500); c.fillStyle = "#135";
    for (let x = 0; x < 800; x += 14) c.fillRect(x, 0, 7, 500);
    window.striped = c.getImageData(0, 0, 800, 500).data;
    if (more.onDownload) more.onDownload = (file) => { window.given = { name: file.imageName, size: file.blob.size, url: file.dataURL.slice(0, 22) }; };
    window.editor = new window.tui.ImageEditor("#e", { includeUI: { loadImage: { path: picture.toDataURL(), name: "striped" }, menuBarPosition: "bottom", ...more }, licenseKey: more.licenseKey, cssMaxWidth: 700, cssMaxHeight: 450 });
    await new Promise((resolve, reject) => { const at = Date.now(), wait = () => (window.editor.ui._initMenuEvent ? resolve() : Date.now() - at > 8000 ? reject(new Error("the image did not load")) : setTimeout(wait, 20)); wait(); });
  }, options);
  /** How far a result still follows the stripes, from 0 (nothing left) to 1, and the widest step between neighbouring columns. */
  const follows = (page, area) => page.evaluate(async ([x, y, w, h]) => {
    const image = new Image(); image.src = window.editor.toDataURL(); await image.decode();
    const canvas = document.createElement("canvas"); canvas.width = image.width; canvas.height = image.height;
    const c = canvas.getContext("2d", { willReadFrequently: true }); c.drawImage(image, 0, 0);
    const got = c.getImageData(x, y, w, h).data, a = [], b = [];
    for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { a.push(window.striped[((y + j) * 800 + x + i) * 4]); b.push(got[(j * w + i) * 4]); }
    const mean = (list) => list.reduce((s, v) => s + v, 0) / list.length, ma = mean(a), mb = mean(b);
    let ab = 0, aa = 0, bb = 0; a.forEach((v, i) => { ab += (v - ma) * (b[i] - mb); aa += (v - ma) ** 2; bb += (b[i] - mb) ** 2; });
    return { share: bb ? Math.abs(ab / Math.sqrt(aa * bb)) : 0, darkest: Math.max(...b), width: image.width, height: image.height };
  }, area);

  await test("shapes, text, undo, redo, flip, rotate, filter, crop, resize", "/", async (page) => {
    await start(page);
    is("result", await page.evaluate(async () => {
      const e = window.editor, out = [];
      const shape = await e.addShape("rect", { fill: "#f00", width: 80, height: 60, left: 200, top: 150 });
      await e.addText("Hello", { position: { x: 300, y: 200 } });
      await e.addShape("circle", { fill: "transparent", stroke: "#0a0", strokeWidth: 4, rx: 30, ry: 20 });
      out.push(e.getObjects().map((o) => o.type).join());
      await e.undo(); await e.undo(); out.push(e.getObjects().length);
      await e.redo(); await e.redo(); out.push(e.getObjects().length);
      await e.changeShape(shape.id, { fill: "#00f" }); out.push(e.getObjectProperties(shape.id, "fill").fill);
      await e.flipX(); await e.rotate(90);
      const turned = new Image(); turned.src = e.toDataURL(); await turned.decode(); out.push(turned.width < turned.height);
      await e.rotate(-90); await e.applyFilter("Grayscale"); out.push(e.hasFilter("Grayscale"));
      await e.crop({ left: 100, top: 100, width: 300, height: 200 }); out.push(JSON.stringify(e.getCanvasSize()));
      await e.undo(); out.push(JSON.stringify(e.getCanvasSize()));
      return out;
    }), ["rect,i-text,circle", 1, 3, "#00f", true, true, '{"width":300,"height":200}', '{"width":800,"height":500}']);
  });

  await test("a cover holds nothing of what it covers", "/", async (page) => {
    await start(page);
    const area = [150, 120, 400, 160], before = await follows(page, area);
    if (before.share < 0.95) throw new Error(`the measure itself fails: ${before.share}`);
    for (const style of ["blur", "pixelate", "solid"]) {
      await page.evaluate(([[left, top, width, height], s]) => window.editor.redact({ left: left + 0.4, top: top + 0.4, width: width - 0.8, height: height - 0.8 }, s), [area, style]);
      const after = await follows(page, area);
      if (after.share > 0.12) throw new Error(`${style} still follows the picture: ${after.share.toFixed(3)}`);
      if (style === "solid" && after.darkest !== 0) throw new Error(`black is not black: ${after.darkest}`);
      is("covers", await page.evaluate(() => window.editor.getObjects().map((o) => [o.type, Math.round(o.width), Math.round(o.height)])), [["redaction", 400, 160]]);
      await page.evaluate(() => window.editor.undo());
      if ((await follows(page, area)).share < 0.95) throw new Error("undo did not bring the picture back");
      await page.evaluate(() => window.editor.redo());
      if ((await follows(page, area)).share > 0.12) throw new Error("redo did not bring the cover back");
      await page.evaluate(() => window.editor.undo());
    }
    is("an area outside the image", await page.evaluate(() => window.editor.redact({ left: 900, top: 0, width: 20, height: 20 }).then(() => "covered", (reason) => reason)), "Invalid parameters.");
  });

  await test("covers are drawn, moved and removed by hand", "/", async (page) => {
    await start(page, { initMenu: "redact" });
    await page.evaluate(() => { window.gone = []; window.editor.on("objectRemoved", (o) => window.gone.push(o.type)); });
    const box = await place(page);
    const drag = async (x1, y1, x2, y2) => { await page.mouse.move(box.x + x1, box.y + y1); await page.mouse.down(); await page.mouse.move(box.x + x2, box.y + y2, { steps: 5 }); await page.mouse.up(); };
    await drag(50, 50, 250, 110);
    await page.click(".tie-redact-button .redact-solid");
    await drag(300, 60, 420, 120);
    is("two covers", await page.evaluate(() => window.editor.getObjects().length), 2);
    await page.click(".tie-redact-button .redact-solid"); // Off again: now covers can be picked up.
    const left = () => page.evaluate(() => Math.round(window.editor.getObjects()[1].left));
    const was = await left();
    await drag(360, 90, 420, 130);
    if ((await left()) - was < 40) throw new Error("a cover could not be moved");
    await page.keyboard.press("Delete");
    is("removed", await page.evaluate(() => [window.editor.getObjects().length, window.gone.join()]), [1, "redaction"]);
    await page.click(".tie-btn-undo");
    is("back after undo", await page.evaluate(() => window.editor.getObjects().length), 2);
    // Picked while another tool is open: its own menu opens, and drawing does not start.
    await page.click(".tie-btn-shape");
    await page.mouse.click(box.x + 100, box.y + 80);
    is("menu", await page.evaluate(() => [window.editor.ui.submenu, window.editor.getDrawingMode()]), ["redact", "NORMAL"]);
  });

  await test("keys in the page's own fields stay there", "/", async (page) => {
    await start(page);
    await page.evaluate(() => { window.presses = 0; document.getElementById("press").onclick = () => { window.presses += 1; }; return window.editor.addShape("rect", { fill: "#f00", width: 200, height: 160, left: 300, top: 200 }); });
    const box = await place(page);
    await page.mouse.click(box.x + 262, box.y + 175);
    await page.evaluate(() => { const f = document.getElementById("field"); f.value = ""; f.focus(); });
    await page.keyboard.type("a b c");
    await page.keyboard.press("Backspace");
    is("field, objects and hand", await page.evaluate(() => [document.getElementById("field").value, window.editor.getObjects().length, window.editor._graphics.getZoomMode()]), ["a b ", 1, "normal"]);
    await page.focus("#press");
    await page.keyboard.press("Space");
    is("button", await page.evaluate(() => [window.presses, window.editor._graphics.getZoomMode()]), [1, "normal"]);
    await page.evaluate(() => document.activeElement.blur());
    await page.keyboard.down("Space");
    is("hand while the space bar is down", await page.evaluate(() => window.editor._graphics.getZoomMode()), "hand");
    await page.keyboard.up("Space");
    await page.mouse.click(box.x + 262, box.y + 175);
    await page.keyboard.press("Backspace");
    is("the editor's own delete", await page.evaluate(() => window.editor.getObjects().length), 0);
  });

  await test("every tool starts with the defaults it is given", "/", async (page) => {
    await start(page, { defaults: { shape: { stroke: "#0075de", strokeWidth: 8 }, icon: { color: "#0a7d33" }, redact: { style: "solid" } } });
    is("given", await page.evaluate(() => { const { shape, icon, redact } = window.editor.ui; return [shape.options, icon._els.iconColorpicker.color, redact.lastType]; }), [{ stroke: "#0075de", fill: "", strokeWidth: 8 }, "#0a7d33", "solid"]);
    await page.click(".tie-btn-shape");
    await page.click(".tie-shape-button .rect");
    const box = await place(page);
    await page.mouse.move(box.x + 80, box.y + 80); await page.mouse.down(); await page.mouse.move(box.x + 200, box.y + 160, { steps: 5 }); await page.mouse.up();
    is("drawn", await page.evaluate(() => { const o = window.editor.getObjects()[0]; return [o.type, o.stroke, o.strokeWidth]; }), ["rect", "#0075de", 8]);
  });

  await test("a crop frame set and applied by code, whatever menu is open", "/", async (page) => {
    await start(page);
    is("size", await page.evaluate(async () => { window.editor.startDrawingMode("CROPPER"); window.editor.setCropzoneRect(16 / 9); await window.editor.crop(window.editor.getCropzoneRect()); return window.editor.getDrawingMode(); }), "NORMAL");
    is("cropped", await page.evaluate(async () => { const i = new Image(); i.src = window.editor.toDataURL(); await i.decode(); return [i.width, i.height]; }), [800, 450]);
  });

  await test("zoomed in, the whole picture is saved, cropped, turned and covered", "/", async (page) => {
    await start(page);
    is("result", await page.evaluate(async () => {
      const e = window.editor, out = [], whole = e.toDataURL(), size = async () => { const i = new Image(); i.src = e.toDataURL(); await i.decode(); return `${i.width}x${i.height}`; };
      const zoom = () => e.zoom({ x: 500, y: 300, zoomLevel: 3 });
      const pixels = async () => { const i = new Image(); i.src = e.toDataURL(); await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d"); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data.join(); };
      const gone = []; e.on("objectRemoved", (o) => gone.push(o.type)); zoom(); out.push(e.toDataURL() === whole, e.getObjects().length); e.resetZoom(); out.push(gone.length);
      await e.crop({ left: 100, top: 100, width: 300, height: 200 }); const plain = await pixels(); await e.undo();
      zoom(); await e.crop({ left: 100, top: 100, width: 300, height: 200 }); out.push(await size(), (await pixels()) === plain, e._graphics.getCanvas().getZoom()); await e.undo(); out.push(e._graphics.getCanvas().getObjects().length);
      zoom(); await e.rotate(90); out.push(await size()); await e.rotate(-90);
      e.redact({ left: 200, top: 100, width: 200, height: 60 }, "solid"); e.resetZoom();
      const { left, top, width, height, scaleX, scaleY } = e._graphics.getCanvas().getObjects()[0]; out.push([left, top, width * scaleX, height * scaleY].map(Math.round).join());
      return out;
    }), [true, 0, 0, "300x200", true, 1, 0, "500x800", "300,130,200,60"]);
    is("history", await page.evaluate(() => [...document.querySelectorAll(".history-item:not(.disabled-item)")].map((i) => i.textContent.replace(/\s+/g, " ").trim()).join()), "Load,rotate (90),rotate (-90),Redaction");
  });

  const drag = async (page, from, to) => { await page.mouse.move(...from); await page.mouse.down(); await page.mouse.move(...to, { steps: 6 }); await page.mouse.up(); };
  const frame = (page) => page.evaluate(() => { const r = window.editor.getCropzoneRect(); return r && [r.left, r.top, r.width, r.height].map(Math.round); });

  await test("a crop frame is pulled by its corner while zoomed, and chosen again after zooming", "/", async (page) => {
    await start(page, { initMenu: "crop" });
    const box = await place(page), at = (x, y) => [box.x + x * box.width / 800, box.y + y * box.height / 500];
    // Zooming with its button ends the cropping while the menu stays open: a shape chosen there works again.
    await page.click(".tie-btn-zoomIn"); await page.mouse.click(...at(400, 250)); await page.waitForTimeout(100);
    await page.click(".preset-square"); is("square", await frame(page), [150, 0, 500, 500]);
    await page.evaluate(() => { window.editor.resetZoom(); window.editor.zoom({ x: 0, y: 0, zoomLevel: 1.5 }); });
    // Its lower right corner, 650 and 500 in the picture, stands outside this view; the upper left one is pulled instead.
    await drag(page, at(225, 1), at(300, 76));
    const [left, top, width, height] = await frame(page);
    if (Math.abs(left - 200) > 4 || Math.abs(top - 50) > 4 || width !== height || Math.abs(left + width - 650) > 2) throw new Error(`the frame went to ${[left, top, width, height]}`);
  });

  await test("handles can be caught on a photo of 12 megapixels", "/", async (page) => {
    await page.evaluate(async () => {
      const c = document.createElement("canvas"); c.width = 4000; c.height = 3000; c.getContext("2d").fillRect(0, 0, 4000, 3000);
      window.editor = new window.tui.ImageEditor("#e", { includeUI: { loadImage: { path: c.toDataURL("image/jpeg"), name: "photo" }, initMenu: "crop" }, cssMaxWidth: 700, cssMaxHeight: 450 });
      await new Promise((ok) => { const wait = () => (window.editor.ui._initMenuEvent ? ok() : setTimeout(wait, 20)); wait(); });
    });
    const box = await place(page), at = (x, y) => [box.x + x * box.width / 4000, box.y + y * box.height / 3000];
    await page.click(".preset-square"); is("square", await frame(page), [500, 0, 3000, 3000]);
    const [x, y] = at(500, 0);
    await drag(page, [x + 5, y + 5], [x + 65, y + 65]); // 5 pixels beside the corner, as a hand does.
    const [left, , width] = await frame(page);
    if (left < 700 || width > 2800) throw new Error(`the corner was not caught: ${left}, ${width}`);
  });

  await test("shapes and sizes of the page's own", "/", async (page) => {
    await start(page, { initMenu: "crop", cropRatios: ["1200x630", "1:1", { label: "Banner <b>", ratio: "4:1" }, 1.6, "free", "nonsense"], resizeSizes: ["400x250", "200x", { label: "Tall", height: 1000 }] });
    await place(page);
    is("buttons", await page.evaluate(() => [...document.querySelectorAll(".tie-crop-preset-button label")].map((l) => l.textContent.trim())), ["1200x630", "Square", "Banner <b>", "1.6", "Custom"]);
    is("the first one stands ready", (await frame(page)).slice(2), [800, 420]);
    await page.click(".tie-crop-preset-button .preset:nth-child(3)"); is("banner", (await frame(page)).slice(2), [800, 200]);
    await page.click(".tie-crop-button .apply"); await page.waitForTimeout(300);
    const size = () => page.evaluate(async () => { const i = new Image(); i.src = window.editor.toDataURL(); await i.decode(); return [i.width, i.height]; });
    is("cropped", await size(), [800, 200]);
    await page.click(".tie-btn-resize");
    await page.click(".tie-resize-preset-button .preset:nth-child(2)"); await page.waitForTimeout(100);
    is("the height follows", await page.evaluate(() => [".tie-width-range-value", ".tie-height-range-value"].map((s) => document.querySelector(s).value)), ["200", "50"]);
    await page.click(".tie-resize-preset-button .preset:nth-child(1)"); await page.click(".tie-resize-button .apply"); await page.waitForTimeout(300);
    is("resized", await size(), [400, 250]);
    await page.click(".tie-btn-undo"); await page.waitForTimeout(200); is("undone", await size(), [800, 200]);
  });

  await test("sliders, defaults, hidden buttons and downloads", "/", async (page) => {
    await start(page, { menu: ["draw", "text", "redact"], initMenu: "draw", defaults: { draw: { color: "#e11d48", width: 20 }, text: { fontFamily: "Arial", color: "#00ff00" } }, hide: ["load", "zoomIn", "zoomOut", "hand"], locale: { "Double Click": "Dubbelklik" } });
    is("defaults", await page.evaluate(() => [window.editor.ui.draw.color, window.editor.ui.draw.width]), ["#e11d48", 20]);
    const knob = await page.locator(".tie-draw-range .tui-image-editor-virtual-range-pointer").boundingBox();
    await page.mouse.move(knob.x + 6, knob.y + 6); await page.mouse.down(); await page.mouse.move(knob.x - 60, knob.y + 6, { steps: 4 }); await page.mouse.up();
    const width = await page.evaluate(() => window.editor.ui.draw.width);
    if (!(width < 14 && width >= 5)) throw new Error(`the slider did not follow: ${width}`);
    is("hidden", await page.evaluate(() => [...document.querySelectorAll(".tui-image-editor-help-menu .tui-image-editor-item")].filter((e) => e.offsetWidth).length + (document.querySelector(".tui-image-editor-load-btn").offsetWidth ? 100 : 0)), 7);
    await page.click(".tie-btn-text");
    const box = await place(page);
    await page.mouse.click(box.x + 560, box.y + 330);
    await page.waitForFunction(() => window.editor.getObjects().length === 1);
    is("text", await page.evaluate(() => { const t = window.editor._graphics.getObjects()[0]; return [t.text, t.fontFamily, t.fill]; }), ["Dubbelklik", "Arial", "#00ff00"]);
    // A shape is added by code while the menu has no shape tool, and picked: the original stopped with an error here.
    await page.evaluate(() => window.editor.addShape("rect", { fill: "#f00", width: 200, height: 160, left: 300, top: 200 }));
    await page.mouse.click(box.x + 262, box.y + 175);
    is("picked", await page.evaluate(() => window.editor._graphics.getActiveObject().type), "rect");
    const [download] = await Promise.all([page.waitForEvent("download"), page.click(".tui-image-editor-header .tui-image-editor-download-btn")]);
    is("file name", download.suggestedFilename(), "striped.png");
  });

  await test("the page can take the file itself; the free edition shows its mark", "/", async (page) => {
    await start(page, { onDownload: true });
    await page.click(".tui-image-editor-header .tui-image-editor-download-btn");
    is("given", await page.evaluate(() => [window.given.name, window.given.size > 500, window.given.url]), ["striped.png", true, "data:image/png;base64,"]);
    await page.waitForSelector(".tui-image-editor-mark");
    if (process.env.LICENSE) {
      await page.evaluate(() => window.editor.destroy());
      await start(page, { licenseKey: process.env.LICENSE });
      await page.waitForTimeout(300);
      is("marks with a license", await page.locator(".tui-image-editor-mark").count(), 0);
    }
  });

  await test("taken off the page at any moment", "/", async (page) => {
    is("left over", await page.evaluate(async () => {
      const styles = document.querySelectorAll("style, link").length, make = (path) => new window.tui.ImageEditor(document.getElementById("e"), { includeUI: { loadImage: { path, name: "x" }, initMenu: "crop" }, cssMaxWidth: 700, cssMaxHeight: 450 });
      make("/slow.png?1").destroy();
      const second = make("/slow.png?2"); await new Promise((r) => setTimeout(r, 100)); second.destroy();
      const third = make("/slow.png?3"); await new Promise((r) => setTimeout(r, 900)); third.destroy();
      document.dispatchEvent(new KeyboardEvent("keydown", { keyCode: 32, bubbles: true }));
      window.dispatchEvent(new Event("resize"));
      const e = document.getElementById("e");
      return [document.querySelectorAll("style, link").length - styles, e.innerHTML, e.className];
    }), [0, "", ""]);
    // And one more in the same place still works.
    await start(page, { initMenu: "redact" });
  });

  for (const [width, menu] of [[330, "crop"], [330, "resize"], [330, "shape"], [600, "text"], [900, "redact"], [1200, "filter"], [1200, "resize"]]) await test(`everything can be reached at ${width} pixels, ${menu}`, "/", async (page) => {
    await page.evaluate((w) => { document.getElementById("place").style.width = `${w}px`; }, width);
    await start(page, { initMenu: menu, ...(menu === "resize" && { resizeSizes: ["1200x630", "1080x1080", "1920x1080", "800x"] }) });
    await place(page);
    is("covered or outside", await page.evaluate(() => {
      const all = [...document.querySelectorAll(".tui-image-editor-help-menu > .tui-image-editor-item, .tui-image-editor-menu > .tui-image-editor-item, .tui-image-editor-header-buttons > div, .tui-image-editor-header-buttons > button, .tui-image-editor-submenu .tui-image-editor-button")];
      return all.filter((e) => e.offsetWidth && !e.querySelector(".tui-image-editor-icpartition")).filter((e) => {
        const r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 14));
        return r.left < 0 || r.right > document.getElementById("e").offsetWidth + 1 || !hit || !e.contains(hit);
      }).map((e) => e.className.toString().slice(0, 60));
    }), []);
  });

  await test("every language has every word", "/", async (page) => {
    const read = (options) => page.evaluate(async (more) => {
      const all = new window.tui.ImageEditor(document.getElementById("e"), { includeUI: { loadImage: { path: "/slow.png", name: "x" }, ...more }, cssMaxWidth: 700, cssMaxHeight: 450 }), e = document.getElementById("e");
      ["Shape", "Load", "Delete"].forEach((name) => all.ui._addHistory(name)); all.ui._addHistory({ name: "flip", args: [0, "reset"] }); all.ui._addHistory({ name: "applyFilter", args: [0, "blendColor", { mode: "subtract" }] }); all.ui._addHistory({ name: "applyFilter", args: [0, "removeColor", {}] });
      const words = [...(function* () { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); while (w.nextNode()) if (!w.currentNode.parentElement.closest("style, svg")) yield w.currentNode.data.trim(); })(), ...[...e.querySelectorAll("[tooltip-content]")].map((n) => n.getAttribute("tooltip-content"))];
      const found = [words.map((w) => w.replace(/\s+/g, " ")), all.ui.localize("Double Click"), e.firstElementChild.lang];
      all.destroy(); return found;
    }, options);
    const [english, , tag] = await read({}); is("without the option", tag, "en");
    const same = /^(|px|SnapApp|#\w+|[\W\d]+)$/, kept = [];
    for (const language of ["ar", "cs", "da", "de", "es", "fi", "fr", "he", "hu", "it", "ja", "ko", "nb", "nl", "pl", "pt", "pt-BR", "ru", "sv", "tr", "uk", "zh-Hans", "zh-Hant"]) {
      const [words, text, lang] = await read({ language });
      is(`${language}: marked and complete`, [lang, words.length, text !== "Double Click"], [language, english.length, true]);
      const left = [...new Set(words.filter((word, i) => word === english[i] && !same.test(word)))];
      if (left.length > 12) throw new Error(`${language} still says ${left.join(", ")}`);
      kept.push(...left);
      if (words.some((word) => /\b(undefined|null)\b/.test(word))) throw new Error(`${language} has a hole`);
    }
    if (process.env.WORDS) console.log("the same in English:", [...new Set(kept)].join(", "));
    is("another country", (await read({ language: "de-AT" }))[2], "de"); is("unknown", (await read({ language: "xx" }))[2], "en");
    await page.evaluate(() => { document.documentElement.lang = "nl-BE"; });
    is("the page's own", (await read({ language: "auto" }))[0].includes("Bijsnijden"), true);
    is("own words come first", (await read({ language: "nl", locale: { Crop: "Knippen" } }))[0].filter((w) => /Knippen|Bijsnijden/.test(w))[0], "Knippen");
  });

  for (const [language, width] of [["de", 330], ["ru", 330], ["hu", 600], ["fr", 900], ["ru", 1200], ["ar", 330]]) await test(`long words stay in reach, ${language} at ${width} pixels`, "/", async (page) => {
    await page.evaluate((w) => { document.getElementById("place").style.width = `${w}px`; }, width);
    await start(page, { initMenu: "crop", language });
    for (const menu of ["resize", "crop", "flip", "rotate", "draw", "shape", "icon", "text", "mask", "filter", "redact"]) {
      if (menu !== "crop") await page.click(`.tie-btn-${menu}`);
      await page.waitForTimeout(menu === "resize" ? 500 : 60);
      is(menu, await page.evaluate(() => {
        const inside = document.getElementById("e").getBoundingClientRect(), all = [...document.querySelectorAll(".tui-image-editor-menu > .tui-image-editor-item, .tui-image-editor-header-buttons > div, .tui-image-editor-header-buttons > button, .tui-image-editor-submenu .tui-image-editor-button")].filter((e) => e.offsetWidth && !e.querySelector(".tui-image-editor-icpartition"));
        return all.filter((e) => { const r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 14)); return r.left < inside.left - 1 || r.right > inside.right + 1 || !hit || !e.contains(hit); }).map((e) => e.className.toString().slice(0, 60)).concat([...document.querySelectorAll(".tui-image-editor-submenu label, .tui-image-editor-submenu span")].filter((e) => e.offsetWidth && e.textContent.trim() && (e.getBoundingClientRect().right > inside.right + 1 || e.getBoundingClientRect().left < inside.left - 1)).map((e) => `text: ${e.textContent.trim()}`)).concat((() => { const boxes = [...document.querySelectorAll(".tui-image-editor-submenu .tui-image-editor-checkbox > label > span")].filter((e) => e.offsetWidth).map((e) => [e, e.getBoundingClientRect()]); return boxes.filter(([e, r]) => boxes.some(([f, q]) => f !== e && r.top < q.bottom && r.bottom > q.top && r.left < q.left && r.right > q.left - 23)).map(([e]) => `over its neighbor: ${e.textContent}`); })());
      }), []);
    }
  });

  // Touch can only be made up in Chromium; the code is the same for a finger in every browser.
  if (name === "chromium") await test("a slider follows a finger", "/", async (page) => {
    await start(page, { initMenu: "draw" });
    const knob = await page.locator(".tie-draw-range .tui-image-editor-virtual-range-pointer").boundingBox(), touch = await context.newCDPSession(page);
    const y = knob.y + 6, send = (type, x) => touch.send("Input.dispatchTouchEvent", { type, touchPoints: x === null ? [] : [{ x, y }] });
    await send("touchStart", knob.x + 6);
    for (let i = 1; i < 7; i += 1) await send("touchMove", knob.x + 6 + i * 12);
    await send("touchEnd", null);
    const width = await page.evaluate(() => window.editor.ui.draw.width);
    if (!(width > 18)) throw new Error(`the slider stayed: ${width}`);
  });

  await test("without the interface", "/", async (page) => {
    is("size and objects", await page.evaluate(async () => {
      const editor = new window.tui.ImageEditor(document.getElementById("e"), { cssMaxWidth: 700, cssMaxHeight: 450 });
      await editor.loadImageFromURL("/slow.png", "x");
      editor.startDrawingMode("REDACT", { style: "solid" });
      const mode = editor.getDrawingMode();
      editor.stopDrawingMode();
      await editor.redact({ left: 10, top: 10, width: 50, height: 20 }, "solid");
      return [mode, editor.getObjects().length, document.querySelectorAll(".tui-image-editor-mark").length, editor.toDataURL().length > 500];
    }), ["REDACT", 1, 0, true]);
  });

  await test("React, StrictMode", "/react", async (page) => {
    await page.waitForFunction(() => window.ready && window.ready());
    is("one editor, its events and its ref", await page.evaluate(async () => {
      await window.instance().redact({ left: 5, top: 5, width: 30, height: 20 });
      window.rerender();
      await new Promise((r) => setTimeout(r, 100));
      await window.instance().redact({ left: 50, top: 5, width: 30, height: 20 });
      return [document.querySelectorAll(".tui-image-editor-main").length, window.heard, window.root().className.includes("mine")];
    }), [1, ["first:redaction", "second:redaction"], true]);
    is("after it is gone", await page.evaluate(async () => { window.unmount(); await new Promise((r) => setTimeout(r, 100)); return document.querySelectorAll(".tui-image-editor-main").length; }), 0);
  });

  await test("Vue 3", "/vue", async (page) => {
    await page.waitForFunction(() => window.ready && window.ready());
    is("events and invoke", await page.evaluate(async () => { await window.view().invoke("redact", { left: 5, top: 5, width: 30, height: 20 }, "solid"); return [document.querySelectorAll(".tui-image-editor-main").length, window.heard]; }), [1, ["redaction"]]);
    is("after it is gone", await page.evaluate(() => { window.unmount(); return document.querySelectorAll(".tui-image-editor-main").length; }), 0);
  });
  await browser.close();
}));
server.close();

// On a server there is no page: importing must work, making an editor must say what to do.
for (const load of [() => import(path.join(dist, "tui-image-editor.mjs")), () => import(path.join(dist, "tui-image-editor.js")), () => import(path.join(dist, "tui-image-editor.min.js"))]) {
  try {
    const { default: ImageEditor } = await load();
    let said = "";
    try { new ImageEditor("#e", {}); } catch (error) { said = error.message; }
    if (!/needs a page/.test(said)) throw new Error(`said "${said}"`);
    passed += 1;
  } catch (error) { failed += 1; console.log("FAIL server:", error.message); }
}
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
