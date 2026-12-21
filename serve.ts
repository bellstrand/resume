// Static file server: bun serve.ts  (PORT env, default 8080)
const root = import.meta.dir;
const server = Bun.serve({
  hostname: "0.0.0.0",
  port: Number(process.env.PORT ?? 8080),
  async fetch(req) {
    let path = decodeURIComponent(new URL(req.url).pathname);
    if (path.includes("..")) return new Response("Forbidden", { status: 403 });
    if (path.endsWith("/")) path += "index.html";
    const file = Bun.file(root + path);
    if (await file.exists()) return new Response(file, { headers: { "Cache-Control": "no-store" } });
    return new Response("Not found", { status: 404 });
  },
});
console.log(`Serving ${root} on http://${server.hostname}:${server.port}`);
