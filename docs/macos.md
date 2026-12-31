# 构建和发布 CraftStation 的两个 Mac 版本

这个分支从 `HernanJiang/CraftStation` 同步源码，安装包和更新信息由 `Shushushu-coder/CraftStation` 提供。同步时保留本分支的提交。首次使用前可用 `git remote -v` 确认 `origin` 指向自己的 fork，`upstream` 指向源仓库。

```sh
git switch main
git fetch upstream main
git merge upstream/main
git push origin main
```

## 下载与发布

[CraftStation for macOS](https://github.com/Shushushu-coder/CraftStation/actions/workflows/macos.yml) 在本仓库的 `main` 每次收到推送时启动。默认使用两台 Intel 运行器并行构建，用 Xcode 和 Rust 交叉编译 arm64 版，在本机编译 x64 版，避免 Apple 芯片运行器排队超时。任一架构失败都不会发布。两边成功后，工作流验证校验值，生成包含两个 ZIP 的 `latest-mac.yml` 和合并后的 Actions 构建产物。

要自动发布，请将根目录 `package.json` 的 `version` 改为高于[当前正式版](https://github.com/Shushushu-coder/CraftStation/releases/latest)的 `X.Y.Z`，将改动推送到 `main`。工作流会为仍处于分支顶端的提交创建 `vX.Y.Z` 标签和一个包含两个架构的 Release。无需提前创建标签。同版本和旧版本只生成构建产物，已有标签不会被覆盖。

在 Actions 里选择 **Run workflow** 并指定 `main` 可手动构建。勾选 `native_arm64` 会切换到 Apple 芯片运行器构建 arm64 版，并使用打包后的 Electron 加载 SQLite 和终端模块。默认只验证，勾选 `publish` 后按同样的版本规则发布。运行器暂时不可用时，可在失败记录中选择 **Re-run failed jobs**。已发布版本的更新入口在 GitHub Releases，客户端不会读取临时 Actions 产物。

未配置 Apple 证书时，构建使用本地签名，未经 Apple 公证。macOS 可能拦截从网上下载的应用，客户端发现新版本时会提示手动下载。正式分发时，在仓库的 Actions secrets 配置 Developer ID Application 证书 `MAC_CSC_LINK` 和密码 `MAC_CSC_KEY_PASSWORD`，并为公证配置 `APPLE_ID`、`APPLE_APP_SPECIFIC_PASSWORD` 和 `APPLE_TEAM_ID`。

## 命令行工具

macOS 初次使用默认关闭外部 CLI 自动更新。可在设置中手动开启，也可从右上角逐个更新。已有配置会保留。使用 Codex 或 Claude Code 之前，需要在本机安装对应的 CLI 并配置账户。

## 本机构建

使用与当前 Mac 架构一致的 Node.js 24、项目指定版本的 pnpm、Rust stable 和 Xcode 命令行工具。在仓库根目录运行以下命令。

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm run codex-protocol:gen
arch=$(node -p process.arch)
node scripts/build-desktop-artifact.mjs --platform mac --arch "$arch"
node scripts/verify-mac.mjs "$arch"
```

产物位于 `release/`。校验脚本检查应用与原生模块架构、签名、DMG 完整性、更新仓库以及 ZIP 的大小和 SHA-512 摘要。
