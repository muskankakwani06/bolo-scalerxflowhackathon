/**
 * `npm run build:demo` -> dist/bolo-demo.html
 * One self-contained page with the kiosk and the doctor screen, for sharing
 * as a link. The real app (npm start) is unchanged; this only bundles it.
 */
import * as esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");

/** Point server-only and absolute imports at their browser versions. */
const demoResolver = {
  name: "bolo-demo",
  setup(build) {
    build.onResolve({ filter: /^\/shared\// }, (a) => ({ path: path.join(root, a.path) }));
    build.onResolve({ filter: /\/lib\/api\.js$/ }, () => ({ path: path.join(here, "fake-api.js") }));
    build.onResolve({ filter: /\/llm\.js$/ }, () => ({ path: path.join(here, "stubs.js") }));
    build.onResolve({ filter: /^node:crypto$/ }, () => ({ path: path.join(here, "stubs.js") }));
  },
};

const result = await esbuild.build({
  entryPoints: [path.join(here, "main.js")],
  bundle: true,
  format: "iife",
  target: "es2022",
  minify: true,
  write: false,
  plugins: [demoResolver],
});

const css = fs.readFileSync(path.join(root, "public/css/styles.css"), "utf8");
const js = result.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const shell = fs.readFileSync(path.join(here, "shell.html"), "utf8");
// Reuse the real pages' markup so the demo never drifts from the app.
const mainOf = (file) => fs.readFileSync(path.join(root, "public", file), "utf8").match(/<main[\s\S]*?<\/main>/)[0];
const html = shell
  .replace("/*STYLES*/", () => css)
  .replace("<!--KIOSK-->", () => mainOf("kiosk.html"))
  .replace("<!--DOCTOR-->", () => mainOf("doctor.html"))
  .replace("/*SCRIPT*/", () => js);

fs.mkdirSync(path.join(root, "dist"), { recursive: true });
fs.writeFileSync(path.join(root, "dist/bolo-demo.html"), html);
console.log(`dist/bolo-demo.html (${Math.round(html.length / 1024)} KB)`);
