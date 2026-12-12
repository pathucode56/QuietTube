"use strict";

const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");

const root = path.join(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));

test("manifest is MV3 and requests only storage plus YouTube host access", () => {
  assert.equal(manifest.manifest_version, 3);
  assert.deepEqual(manifest.permissions, ["storage"]);
  assert.ok(manifest.host_permissions.every((entry) => entry.startsWith("https://") && entry.includes("youtube.com")));
  assert.equal(manifest.content_scripts[0].matches.every((entry) => entry.startsWith("https://") && entry.includes("youtube.com")), true);
});

test("manifest icons are valid PNG files with declared dimensions", () => {
  for (const [size, file] of Object.entries(manifest.icons)) {
    const png = fs.readFileSync(path.join(root, file));
    assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
    assert.equal(png.readUInt32BE(16), Number(size));
    assert.equal(png.readUInt32BE(20), Number(size));
  }
});

test("manifest entry-point files all exist", () => {
  const paths = [
    manifest.action.default_popup,
    manifest.options_page,
    manifest.background.service_worker,
    ...manifest.content_scripts.flatMap((contentScript) => contentScript.js)
  ];
  for (const file of paths) {
    assert.equal(fs.existsSync(path.join(root, file)), true, `missing manifest file: ${file}`);
  }
});
