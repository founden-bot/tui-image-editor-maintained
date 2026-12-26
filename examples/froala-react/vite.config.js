import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/** Stands in for your own upload route: keeps each picture in memory and answers with its address, as Froala asks. */
function uploads() {
  const pictures = [];
  const route = async (req, res, next) => {
    if (req.method === "POST") {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const form = await new Response(Buffer.concat(chunks), { headers: { "content-type": req.headers["content-type"] } }).formData();
      const file = form.get("file");
      pictures.push({ type: file.type, bytes: Buffer.from(await file.arrayBuffer()) });
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ link: `/api/images/${pictures.length}` }));
      return;
    }
    const picture = pictures[Number(req.url.slice(1)) - 1];
    if (!picture) return next();
    res.setHeader("content-type", picture.type);
    res.end(picture.bytes);
  };
  const use = (server) => { server.middlewares.use("/api/images", route); };
  return { name: "example-uploads", configureServer: use, configurePreviewServer: use };
}

export default defineConfig({ plugins: [react(), uploads()] });
