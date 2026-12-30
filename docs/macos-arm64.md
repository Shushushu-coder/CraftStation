# 在 Apple 芯片的 Mac 上构建 CraftStation

这个分支从 `HernanJiang/CraftStation` 同步源码，安装包和更新信息由 `Shushushu-coder/CraftStation` 提供。同步时保留本分支的提交。首次使用前可用 `git remote -v` 确认 `origin` 指向自己的 fork，`upstream` 指向源仓库。

```sh
git switch main
git fetch upstream main
git merge upstream/main
git push origin main
```

## 下载与发布

推送到 fork 的 `main` 分支后，打开 [Mac 构建记录](https://github.com/Shushushu-coder/CraftStation/actions/workflows/macos-arm64.yml)，从成功运行的 Artifacts 下载构建产物。解压后打开 DMG，将应用拖入“应用程序”。此工作流仅为 Apple 芯片打包。

每次推送只生成构建产物。需要公开新版本时，在同一工作流选择 Run workflow，分支选 `main` 并勾选 `publish`。版本取自 `package.json`。同名 Release 已存在时发布会失败，以免覆盖旧版本。客户端从 fork 的 GitHub Releases 检查更新，无法从临时的 Actions 产物更新。

未配置 Apple 证书时，构建使用本地签名，未经 Apple 公证。macOS 可能拦截从网上下载的应用，客户端发现新版本时会提示手动下载。正式分发时，在仓库的 Actions secrets 配置 Developer ID Application 证书 `MAC_CSC_LINK` 和密码 `MAC_CSC_KEY_PASSWORD`，并为公证配置 `APPLE_ID`、`APPLE_APP_SPECIFIC_PASSWORD` 和 `APPLE_TEAM_ID`。

## 命令行工具

macOS 初次使用默认关闭外部 CLI 自动更新。可在设置中手动开启，也可从右上角逐个更新。已有配置会保留。使用 Codex 或 Claude Code 之前，需要在本机安装对应的 CLI 并配置账户。

## 本机构建

使用 arm64 版 Node.js 24、项目指定版本的 pnpm、Rust stable 和 Xcode 命令行工具。在仓库根目录运行以下命令。

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm run codex-protocol:gen
node scripts/build-desktop-artifact.mjs --platform mac --arch arm64
node scripts/verify-mac-arm64.mjs
```

产物位于 `release/`。校验脚本检查应用与原生模块架构、签名、DMG 完整性、更新仓库以及 ZIP 的大小和 SHA-512 摘要。
