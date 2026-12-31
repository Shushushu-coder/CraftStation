// Validate exactly the artifacts that the fork uploads, including the ZIP referenced by the feed.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { accessSync, constants, createReadStream, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { parse } from "yaml";
import { desktopRelease } from "../src/shared/desktopRelease.ts";

const root = resolve(import.meta.dirname, "..");
const release = resolve(root, process.argv[3] ?? "release");
const arch = process.argv[2] ?? process.arch;
assert.ok(["arm64", "x64"].includes(arch));
const cpu = arch === "x64" ? "x86_64" : "arm64";
const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const base = `CraftStation-${version}-${arch}`;
const contents = join(
  release,
  arch === "x64" ? "mac" : "mac-arm64",
  "CraftStation.app",
  "Contents",
);
const resources = join(contents, "Resources");
const modules = join(resources, "app.asar.unpacked", "node_modules");
const pty = join(modules, "node-pty", "prebuilds", `darwin-${arch}`);
const helper = join(pty, "spawn-helper");
const sidecar = join(
  resources,
  "peripheral-sidecar",
  `darwin-${arch}`,
  "craftstation-peripheral-sidecar",
);

for (const file of [
  join(contents, "MacOS", "CraftStation"),
  join(modules, "better-sqlite3", "build", "Release", "better_sqlite3.node"),
  join(pty, "pty.node"),
  helper,
  sidecar,
]) {
  execFileSync("lipo", [file, "-verify_arch", cpu]);
}
for (const file of [helper, sidecar]) accessSync(file, constants.X_OK);
execFileSync("codesign", ["--verify", "--deep", "--strict", resolve(contents, "..")]);
execFileSync("hdiutil", ["verify", join(release, `${base}.dmg`)], { stdio: "ignore" });

for (const ext of ["zip", "dmg"]) {
  assert.ok(statSync(join(release, `${base}.${ext}.blockmap`)).size > 0);
}
// Run packaged code with the exact Electron ABI on native runners.
if (process.arch === arch) {
  execFileSync(
    join(contents, "MacOS", "CraftStation"),
    [
      "-e",
      `
    const dir = process.argv[1];
    const DB = require(dir + "/better-sqlite3");
    const db = new DB(":memory:");
    if (db.prepare("SELECT 1").pluck().get() !== 1) throw Error("SQLite smoke test failed");
    db.close();
    require(dir + "/node-pty");
  `,
      join(resources, "app.asar", "node_modules"),
    ],
    {
      env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" },
      timeout: 30000,
    },
  );
}

const config = parse(readFileSync(join(resources, "app-update.yml"), "utf8"));
assert.equal(config.provider, "github");
assert.equal(config.owner, desktopRelease.owner);
assert.equal(config.repo, desktopRelease.repo);
const feed = parse(readFileSync(join(release, "latest-mac.yml"), "utf8"));
assert.equal(feed.version, version);
const zip = `${base}.zip`;
const entry = feed.files.find((file) => file.url === zip);
assert.ok(entry, `Missing updater ZIP in latest-mac.yml: ${zip}`);
const path = join(release, zip);
assert.equal(entry.size, statSync(path).size);
const hash = createHash("sha512");
for await (const chunk of createReadStream(path)) hash.update(chunk);
assert.equal(entry.sha512, hash.digest("base64"));
console.log(`Verified ${base}: app, native binaries, DMG and updater feed.`);
