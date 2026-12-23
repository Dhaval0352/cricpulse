import { createHash } from "node:crypto";
import { build } from "esbuild";
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
const demo = process.argv[2];
const files = {
  "inter.woff2":
    "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  "sport.woff2":
    "@fontsource/barlow-condensed/files/barlow-condensed-latin-800-italic.woff2",
  "in.svg": "flag-icons/flags/4x3/in.svg",
  "au.svg": "flag-icons/flags/4x3/au.svg",
};
for (const [name, src] of Object.entries(files))
  copyFileSync("node_modules/" + src, "public/" + name);
writeFileSync(
  "public/credits.txt",
  [
    "@fontsource-variable/inter",
    "@fontsource/barlow-condensed",
    "flag-icons",
    "lucide-react",
    "react",
    "react-dom",
  ]
    .map(
      (name) =>
        name + "\n" + readFileSync("node_modules/" + name + "/LICENSE", "utf8"),
    )
    .join("\n"),
);
const bundle = await build({
  entryPoints: ["client.jsx"],
  bundle: true,
  minify: true,
  define: {
    __PHONE__: String(!!demo && process.argv[3] === "--phone"),
    __DEMO__: String(!!demo),
  },
  write: false,
});
const js = bundle.outputFiles[0].text;
if (!demo) {
  const html = readFileSync("index.html", "utf8");
  const worker = readFileSync("sw.js", "utf8");
  const version = createHash("sha256")
    .update(js)
    .update(readFileSync("public/style.css"))
    .update(html)
    .update(worker)
    .digest("hex")
    .slice(0, 16);
  writeFileSync("public/app.js", js);
  writeFileSync("public/index.html", html.replaceAll("__BUILD__", version));
  writeFileSync("public/sw.js", worker.replaceAll("__BUILD__", version));
} else {
  const inline = (name) =>
    "data:" +
    { woff2: "font/woff2", svg: "image/svg+xml", webp: "image/webp" }[
      name.split(".").pop()
    ] +
    ";base64," +
    readFileSync("public/" + name).toString("base64");
  const css = readFileSync("public/style.css", "utf8").replace(
    /url\(["']?\/([\w.-]+)["']?\)/g,
    (_, name) => "url(" + inline(name) + ")",
  );
  writeFileSync(
    demo,
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CricPulse • Offline demo</title><style>' +
      css +
      '</style><div id="root"></div><script>' +
      js +
      "</script><!--" +
      readFileSync("public/credits.txt", "utf8").replaceAll("--", "- -") +
      "--></html>",
  );
}
