import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { createApp } from "./app.js";
import { openDatabase } from "./db.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const store = openDatabase(
  process.env.DB_PATH || resolve(root, "data/sprintmatch.sqlite"),
);
const app = createApp(store);
if (process.argv.includes("--production")) {
  const express = (await import("express")).default;
  app.use(express.static(resolve(root, "dist")));
  app.get("/{*path}", (req, res) =>
    res.sendFile(resolve(root, "dist/index.html")),
  );
} else {
  const { createServer } = await import("vite");
  const vite = await createServer({
    root,
    server: { middlewareMode: true },
    appType: "spa",
  });
  app.use(vite.middlewares);
}
const port = Number(process.env.PORT || 4190),
  host = process.env.HOST || "127.0.0.1";
const server = app.listen(port, host, () =>
  console.log(
    `SprintMatch listo: http://localhost:${port}\nDatos guardados en SQLite. Ctrl+C para detener.`,
  ),
);
server.on("error", (error) => {
  console.error(
    error.code === "EADDRINUSE"
      ? `El puerto ${port} está ocupado. Define PORT con otro puerto.`
      : error.message,
  );
  process.exit(1);
});
