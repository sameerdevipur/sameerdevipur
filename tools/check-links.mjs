import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";

// Use URL paths even on Windows, where filesystem paths use backslashes.
// Optional arguments allow a second build under a GitHub Pages project path.
const root = resolve(process.argv[2] || "_site");
const base = new URL(process.argv[3] || "/", "https://preview.invalid/");
const files = new Set(
  readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name)),
);
const documents = new Map();
const anchors = new Map();
const failures = [];

for (const file of files) {
  if (!/\.(html|css)$/.test(file)) continue;

  const source = readFileSync(file, "utf8");
  documents.set(file, source);
  if (file.endsWith(".html")) {
    const ids = source.matchAll(/\sid=["']([^"']+)["']/gi);
    anchors.set(file, new Set(Array.from(ids, (match) => match[1])));
  }
}

function resolves(source, reference) {
  const url = new URL(reference, source);
  if (url.origin !== base.origin) return true;
  if (!url.pathname.startsWith(base.pathname)) return false;

  const path = decodeURIComponent(url.pathname.slice(base.pathname.length));
  const file = join(root, path, url.pathname.endsWith("/") ? "index.html" : "");
  if (!files.has(file)) return false;

  return (
    !url.hash || !anchors.has(file) || anchors.get(file).has(decodeURIComponent(url.hash.slice(1)))
  );
}

for (const [file, contents] of documents) {
  const path = relative(root, file).split(sep).join("/");
  const source = new URL(path, base);
  const pattern = file.endsWith(".css")
    ? /url\(\s*["']?([^"')]+)["']?\s*\)/gi
    : /\b(?:href|src)=["']([^"']+)["']/gi;

  for (const [, reference] of contents.matchAll(pattern)) {
    if (!resolves(source, reference)) failures.push(`${path} -> ${reference}`);
  }
}

if (failures.length) {
  console.error(`Found ${failures.length} broken local reference(s):`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}

console.log(
  `Checked ${anchors.size} pages and ${documents.size - anchors.size} stylesheets. All local references resolve.`,
);
