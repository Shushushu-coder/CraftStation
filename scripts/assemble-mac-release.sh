#!/usr/bin/env bash
set -euo pipefail
version=$(node -p 'require("./package.json").version')
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
cd "${1:?Expected the directory containing both Mac builds}"
for arch in arm64 x64; do
  base="CraftStation-$version-$arch"
  for ext in dmg zip dmg.blockmap zip.blockmap; do
    test -s "$base.$ext" || { echo "Missing $base.$ext" >&2; exit 1; }
  done
  shasum -a 256 "$base.dmg" "$base.zip" | diff - "SHA256SUMS-$arch"
done
mv SHA256SUMS-arm64 SHA256SUMS
# JSON is valid YAML. Keep x64 as the legacy default and list both ZIPs.
node - "$version" <<'JS'
const fs = require("node:fs");
const crypto = require("node:crypto");
const version = process.argv[2];
const files = ["x64", "arm64"].map(arch => {
  const url = `CraftStation-${version}-${arch}.zip`;
  const bytes = fs.readFileSync(url);
  const sha512 = crypto.createHash("sha512").update(bytes).digest("base64");
  return { url, sha512, size: bytes.length };
});
const { url: path, sha512 } = files[0];
const feed = { version, files, path, sha512, releaseDate: new Date().toISOString() };
fs.writeFileSync("latest-mac.yml", JSON.stringify(feed, null, 2) + "\n");
JS
