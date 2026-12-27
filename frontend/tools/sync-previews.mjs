// Run before development/build. A clean checkout only needs Node. Regeneration
// uses the existing Chrome integration environment, never a user's session.
import { createHash } from "node:crypto";
import { readFileSync, existsSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const backend = join(root, "../backend");
const registry = join(backend, "vehicles");
const read = name => JSON.parse(readFileSync(join(registry, name + ".json"), "utf8"));
const sha = value => createHash("sha256").update(value).digest("hex");
const text = path => readFileSync(join(root, path), "utf8").replaceAll("\r\n", "\n");
const check = process.argv.includes("--check");
const files = ["studio_assets", "studies"];
if (!existsSync(registry) && !check && process.env.NEXT_STANDALONE === "1") {
  // A frontend-only container receives prebuilt public files from the checkout.
  console.log("Using packaged previews");
  process.exit(0);
}

const pipeline = sha(["app/garage/studio/model.ts", "tools/render-stills.mjs", "tools/catalog-images.mjs"]
  .map(text).join("\n") + JSON.parse(text("package-lock.json")).packages["node_modules/three"].version);
const previous = read("renders");
const stale = [];
const outputs = (image, mount) => {
  const paths = [join(root,"public",image), join(root,"public/studio/thumbs",basename(image))];
  if (!paths.every(path => existsSync(path))) return "";
  return sha(JSON.stringify(mount) + paths.map(path => sha(readFileSync(path))).join(""));
};
for (const file of files) {
  const manifest = join(registry, file + ".json");
  const raw = readFileSync(manifest, "utf8");
  const versions = new Map();
  for (const entry of read(file)) {
    const digest = sha(readFileSync(join(root,"public",entry.path)));
    if (entry.version !== digest.slice(0,10)) {
      if (check) throw Error("Stale model version for " + entry.path);
      // Keep registry formatting and all unrelated data intact. This updates
      // only already registered local assets, never discovers new models.
      if (!/^[0-9a-f]{10}$/.test(entry.version) || versions.has(entry.version)) {
        throw Error("Ambiguous model version for " + entry.path);
      }
      versions.set(entry.version, digest.slice(0,10));
      entry.version = digest.slice(0,10);
    }
    const config = { ...entry };
    for (const key of ["codes","credit","prototype","unfinished","id"]) delete config[key];
    const signature = sha(pipeline + digest + JSON.stringify(config));
    if (entry.codes.some(code => {
      const row = previous[code];
      return !row || row.version !== entry.version || !row.revision ||
        sha(signature + outputs(row.image, row.mount)).slice(0,16) !== row.revision;
    })) stale.push({ entry, signature });
  }
  if (versions.size) {
    const updated = raw.replace(/("version"\s*:\s*")([0-9a-f]{10})"/g, (_, prefix, old) =>
      prefix + (versions.get(old) ?? old) + '"');
    writeFileSync(manifest, updated);
  }
}
const codes = stale.map(({entry}) => entry.codes[0]);
if (codes.length) {
  if (check) throw Error("Stale studio previews: " + codes.join(", "));
  const local = join(backend, ".venv", process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
  const python = existsSync(local) ? local : process.platform === "win32" ? "python" : "python3";
  function run(command, args) {
    const result = spawnSync(command, args, { cwd: root, stdio:"inherit" });
    if (result.error || result.status !== 0) throw result.error ?? Error("Preview generation failed");
  }
  run(python, ["tools/render_stills.py", ...codes]);
  run(process.execPath, ["tools/catalog-images.mjs", ...codes]);
  const rows = read("renders");
  for (const {entry, signature} of stale) for (const code of entry.codes) {
    const row = rows[code];
    const hash = outputs(row.image, row.mount);
    if (!hash) throw Error("Missing output for " + code);
    row.revision = sha(signature + hash).slice(0,16);
  }
  writeFileSync(join(registry, "renders.json"), JSON.stringify(rows,null,2)+"\n");
}
const { checkPhotoCards } = await import("./photo-privacy.mjs");
await checkPhotoCards(join(root, "public/studio"), read("references"), read("renders"), check);
console.log("Studio previews updated:", codes.length);
