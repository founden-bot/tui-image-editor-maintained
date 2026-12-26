// Which ways of dealing with the two Fabric.js advisories really take the affected code out of an app that uses
// tui-image-editor? Installs each one in a folder of its own, audits it, bundles it, and asks the editor in a browser:
//   works    how many of 12 editing steps give the right result
//   used     how often the editor itself called Fabric's SVG writer during those steps
//   svg      what that writer does with an object id that holds markup (a harmless <b>)
//   guard    whether switching the writer off, as in the README, holds, and whether saving still works
// Run: npm i esbuild playwright && npx playwright install chromium && node check.mjs
import { build } from "esbuild"; import { chromium } from "playwright";
import { execFileSync } from "node:child_process"; import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os"; import { join } from "node:path";

const old = "3.15.3";
const ways = {
  "tui-image-editor 3.15.3 as it is": [old],
  "fabric overridden to 5.5.2": [old, "5.5.2"],
  "fabric overridden to 7.4.0": [old, "7.4.0"],
  "fabric overridden to fabric-pure-browser": [old, "npm:fabric-pure-browser@^4"],
  "@brezel/tui-image-editor": ["npm:@brezel/tui-image-editor@^4"],
  "tui-image-editor-maintained": ["npm:tui-image-editor-maintained@^4"],
};
const root = mkdtempSync(join(tmpdir(), "fabric-advisories-")), browser = await chromium.launch();
const npm = (dir, ...args) => { try { return execFileSync("npm", args, { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }); } catch (e) { return e.stdout || ""; } };

for (const [name, [editor, fabric]] of Object.entries(ways)) {
  const dir = join(root, name.replace(/\W+/g, "-")); mkdirSync(dir);
  writeFileSync(join(dir, "package.json"), JSON.stringify({ private: true, dependencies: { "tui-image-editor": editor }, ...(fabric && { overrides: { fabric } }) }));
  npm(dir, "install", "--ignore-scripts", "--no-audit", "--no-fund");
  const audit = JSON.parse(npm(dir, "audit", "--json", "--omit=optional") || "{}").metadata?.vulnerabilities?.total;
  writeFileSync(join(dir, "in.js"), `import E from "tui-image-editor"; window.ImageEditor = E.default || E;`);
  await build({ entryPoints: [join(dir, "in.js")], bundle: true, format: "iife", outfile: join(dir, "out.js"), logLevel: "silent" });
  const js = readFileSync(join(dir, "out.js"), "utf8").replace(/(_?toSVG: function[^{]{0,40}\{)/g, "$1window.used=(window.used||0)+1;");
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  await page.route("**/*", (r) => { const u = new URL(r.request().url()); return u.pathname === "/" ? r.fulfill({ contentType: "text/html", body: `<meta charset="utf-8"><div style="height:800px"><div id="e"></div></div><script src="/out.js"></script>` }) : u.pathname === "/out.js" ? r.fulfill({ contentType: "text/javascript", body: js }) : /^(data|blob):/.test(u.protocol) ? r.continue() : r.abort(); });
  await page.goto("http://editor.test/");
  const result = await page.evaluate(async () => {
    const c = document.createElement("canvas"); c.width = 600; c.height = 400; c.getContext("2d").fillRect(0, 0, 600, 400);
    const e = new window.ImageEditor("#e", { includeUI: { loadImage: { path: c.toDataURL(), name: "a" } }, cssMaxWidth: 700, cssMaxHeight: 450, usageStatistics: false });
    await new Promise((ok) => setTimeout(ok, 700));
    const size = async (w, h) => { const i = new Image(); i.src = e.toDataURL(); await i.decode(); return i.width === w && i.height === h; };
    const steps = [
      async () => (await e.loadImageFromURL(c.toDataURL(), "b")).newWidth === 600, async () => !!(await e.addShape("rect", { fill: "#0a0", width: 80, height: 60, left: 200, top: 200 })).id,
      async () => !!(await e.addText("Hello", {})).id, async () => !!(await e.addIcon("arrow", {})).id, async () => (await e.undo(), true), async () => (await e.redo(), true),
      async () => (await e.applyFilter("Grayscale", {}), e.hasFilter("Grayscale")), async () => (await e.flipX()).flipX === true, async () => (await e.rotate(90), true),
      () => size(400, 600), async () => (await e.crop({ left: 20, top: 30, width: 200, height: 150 }), true), () => size(200, 150),
    ];
    let works = 0; for (const s of steps) try { if (await s()) works++; } catch { /* counted as not working */ }
    const used = window.used || 0, canvas = e._graphics.getCanvas();
    await e.addShape("rect", { fill: "#00f", width: 40, height: 40, left: 60, top: 60 });
    const shape = canvas.getObjects().at(-1); shape.id = `x"><b data-marker="1">`;
    if (!canvas.toSVG) return { works: `${works} of 12`, used, svg: "has no SVG writer" };
    const svg = canvas.toSVG().includes(`<b data-marker="1">`) ? "AFFECTED, the markup came through" : "not affected, the markup is escaped";
    for (const start of [canvas, canvas.backgroundImage]) for (let p = start; (p = Object.getPrototypeOf(p)); ) if (Object.hasOwn(p, "toSVG")) p.toSVG = () => { throw new Error("SVG export is switched off"); };
    const off = [canvas, shape].every((o) => { try { o.toSVG(); return false; } catch { return true; } });
    return { works: `${works} of 12`, used, svg, guard: `${off ? "holds" : "DOES NOT HOLD"}, saving ${(await size(200, 150)) ? "works" : "FAILS"}` };
  });
  console.log(`${name}\n  npm audit: ${audit} reports\n ${Object.entries(result).map(([k, v]) => ` ${k}: ${v}`).join("\n ")}`);
  await page.close();
}
await browser.close();
