// Validate exactly the artifacts that the fork uploads, including the ZIP referenced by the feed.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { accessSync, constants, createReadStream, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { parse } from "yaml";
import { desktopRelease } from "../src/shared/desktopRelease.ts";

const root = resolve(import.meta.dirname, "..");
const release = join(root, "release");
const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const base = `CraftStation-${version}-arm64`;
const contents = join(release, "mac-arm64", "CraftStation.app", "Contents");
const resources = join(contents, "Resources");
const modules = join(resources, "app.asar.unpacked", "node_modules");
const pty = join(modules, "node-pty", "prebuilds", "darwin-arm64");
const helper = join(pty, "spawn-helper");
const sidecar = join(
  resources,
  "peripheral-sidecar",
  "darwin-arm64",
  "craftstation-peripheral-sidecar",
);

for (const file of [
  join(contents, "MacOS", "CraftStation"),
  join(modules, "better-sqlite3", "build", "Release", "better_sqlite3.node"),
  join(pty, "pty.node"),
  helper,
  sidecar,
]) {
  execFileSync("lipo", [file, "-verify_arch", "arm64"]);
}
for (const file of [helper, sidecar]) accessSync(file, constants.X_OK);
execFileSync("codesign", ["--verify", "--deep", "--strict", resolve(contents, "..")]);
execFileSync("hdiutil", ["verify", join(release, `${base}.dmg`)], { stdio: "ignore" });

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
