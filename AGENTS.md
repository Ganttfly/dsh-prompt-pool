# AGENTS.md

这个仓库是 DSH 插件「提示池 / Prompt pool」的源码，发布物是 `plugin/`。

## 发版

照 [docs/RELEASE.md](docs/RELEASE.md) 一步步做。现状盘点在 [docs/PUBLISHING.md](docs/PUBLISHING.md) §0，
发版前更新；§1–§8 是一次性准备记录，不用重走。

## 固定事实（改之前先确认是不是真需要改）

- **发布的是 `plugin/`**：根 `package.json` 是 `private: true` 的 workspace 壳，只用于跑测试，不要发布它。
  根清单必须保留 `"workspaces": ["plugin"]`，dshfind 靠它才能看到子包里的 `dsh.bundle`。
- **版本号有两处**：`plugin/package.json` 的 `version` 与 `plugin/client.js` 的 `const PLUGIN_VERSION`。
  `npm run check`（`tools/smoke.js`）会拦不一致。
- **npm 页面渲染 `plugin/README.md`**，不是仓库根 README。改文档要同步三处：
  `README.md`、`README.zh.md`、`plugin/README.md`。
- **publish 必须显式 `--registry=https://registry.npmjs.org`**（本机默认是 npmmirror）。
- **提交身份** `GanttShen <444483@qq.com>`，已写进仓库本地 git config。
- **不要提交** `design/`、`_shots/`、`_ref/`、`asar-files.tsv`、`*.tgz`（均在 `.gitignore`）。

## 常用命令

```powershell
npm run check                                  # lint + 29 个脚本
npm run lint
cd plugin; npm pack --dry-run                  # 核对 9 个文件
cd plugin; npm publish --access public --registry=https://registry.npmjs.org
```

## 文档

- `docs/RELEASE.md` — 发版操作手册（含故障表与可复制的脚本）
- `docs/PUBLISHING.md` — 一次性准备清单与现状盘点
- `docs/brand/` — 图标规格与成品；`plugin/icon.svg` 是插件里实际用的那张
