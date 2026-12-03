# 发布手册

> 这是唯一的发版文档：日常发版照 §0–§14 做，需要知道「为什么这么规定」时看正文里的补充说明，
> 很久才用一次的清单放在附录 A–C。原来的 `docs/PUBLISHING.md` 已于 2026-11-30 合并进来，
> 全文仍在 git 历史里（`git log --follow -- docs/PUBLISHING.md`）。

这份手册按「一次真实发版」的顺序写：每一节都是上一步的产物是下一步的输入，最后一节是核对。
2026-11-10 到 2026-11-30 之间发了 13 个版本，2.2.x 那三次的坑都收进了第 13 节。

---

## 0. 三条硬规则

**1. 版本号有两处，改一处等于没改。**
`plugin/package.json` 的 `version` 和 `plugin/client.js` 的 `const PLUGIN_VERSION` 必须相等，
`tools/smoke.js` 会把不一致拦在 `npm run check` 里。后者是界面右下角与「关于」里显示的版本。

**2. npm 页面渲染的是 `plugin/README.md`，不是仓库根目录的 README。**
想改 npm 页面上看到的东西，必须改 `plugin/README.md`；只改根 README 再发包，npm 页面不会变。
2.2.1 就是这么白发的，补救方式见第 12 节。

**3. publish 必须显式指定官方 registry。**
这台机器 npm 的默认 registry 是 `https://registry.npmmirror.com/`，不加 `--registry` 会发到镜像源上。

---

## 1. 环境

| 项 | 值 |
|---|---|
| 仓库 | `D:\Hotpot\dsh-prompt-pool` |
| 包目录（publish 的 workdir） | `D:\Hotpot\dsh-prompt-pool\plugin` |
| 提交身份 | `GanttShen <444483@qq.com>`，已写进仓库本地 git config，不必每条命令带 `-c` |
| GitHub 仓库 | `Ganttfly/dsh-prompt-pool`，分支 `main` |
| npm 包名 | `dsh-prompt-pool` |
| 测试命令 | `npm run check`（= `tools/lint.js` + `tools/run-tests.js`，共 33 个脚本） |

**当前状态**（每次发版只改这三行）：

| 项 | 值 |
|---|---|
| 已发布最新版 | `2.3.0`（`npm view dsh-prompt-pool version`） |
| 两处版本号 | `plugin/package.json` = 2.3.0，`plugin/client.js` 的 `PLUGIN_VERSION` 同步 |
| 打包产物 | 9 个文件、约 153.1 kB（解压约 669.6 kB） |

其余都是固定事实：宿主实测 DSH 0.2.2-rc.1；1.5.0 / 2.0.0 / 2.1.0 只在本地开发过、没有打 tag 也没有发布，
所以 npm 上从 1.4.1 直接跳到 2.2.0 —— 这三个版本号在 CHANGELOG 里因此不加方括号（第 4 步）。
市场收录：dshfind 每日探测 `latest`，会自动跟上；awesome-dsh-plugin 是 PR 制的，见第 11 节。

这台机器没有 `gh` CLI，也没有 PowerShell heredoc。因此：

- 多行提交信息写文件再 `git commit -F`，不要用 `-m "第一行`n第二行"`（`n` 在双引号里是转义）；
- 调 GitHub API 用 `Invoke-RestMethod` / `Invoke-WebRequest`，token 从 git 凭据里取（见第 9 节）；
- 字符串替换用 `.Replace()`（字面量），不要用 `-replace`（正则），也不要在双引号里写 `$&`（不会展开）。

---

## 2. 决定发不发、发什么号

| 改动 | 版本 |
|---|---|
| 只改文档、截图、README、市场条目摘要 | patch（例如 2.2.0 → 2.2.1） |
| 新功能、界面调整 | minor |
| 破坏性改动（存储结构、配置迁移方式变了） | major |

**只改文档也要发。** npm 页面上的 README 来自 tarball，不发新版本，页面上永远停在旧文字。
代价是每次只多一个 patch 号，不必纠结。

一个版本发一次，不要在一个版本里堆两天的工作——tag、release、市场条目都对着一对一的号。

---

## 3. 第 1 步：改版本号

```powershell
cd D:\Hotpot\dsh-prompt-pool\plugin
$old = '2.2.2'; $new = '2.2.3'          # 只改这两行

$pkg = Get-Content package.json -Raw
Set-Content -LiteralPath package.json -Value $pkg.Replace("`"version`": `"$old`"", "`"version`": `"$new`"") -NoNewline

$c = Get-Content client.js -Raw
Set-Content -LiteralPath client.js -Value $c.Replace("const PLUGIN_VERSION = '$old';", "const PLUGIN_VERSION = '$new';") -NoNewline

Select-String -Path package.json -Pattern '"version"'
Select-String -Path client.js -Pattern 'const PLUGIN_VERSION'
```

两行输出必须都是新版本号。顺手量一下包体，第 5 节的表格要用：

```powershell
npm pack --dry-run --json 2>$null | ConvertFrom-Json |
  ForEach-Object { "files=$($_.files.Count) size=$($_.size) unpacked=$($_.unpackedSize)" }
```

---

## 4. 第 2 步：写 CHANGELOG

结构（Keep a Changelog 1.1.0）：

```markdown
## [Unreleased]

_No unreleased changes._

## [2.2.3] — 2026-12-01

一句话说清这个版本做了什么（文档版就写「docs only，插件代码与上一版逐字节相同」）。

### Added
### Changed
### Fixed
```

规则：

1. `## [Unreleased]` 永远留在最上面，没有内容就写 `_No unreleased changes._`。
2. 已发布的版本用 `## [X.Y.Z] — YYYY-MM-DD`，日期是**发布当天**。
3. **没有发过 npm 的版本不要用方括号**：写 `## 2.1.0 — 2026-11-24`，不加 `[..]`，也不加链接引用，
   否则底部链接指向一个不存在的 tag。发过的才加方括号。
4. 只写用户能感知的改动，按 Added / Changed / Fixed / Removed 归类；同一个事实出现两次就删掉一处
   （2.2.0 重写时就删了六七条这类重复）。
5. 底部链接区跟着改，`[Unreleased]` 指向**新版本**：

```markdown
[Unreleased]: https://github.com/Ganttfly/dsh-prompt-pool/compare/v2.2.3...HEAD
[2.2.3]: https://github.com/Ganttfly/dsh-prompt-pool/releases/tag/v2.2.3
[2.2.2]: https://github.com/Ganttfly/dsh-prompt-pool/releases/tag/v2.2.2
```

---

## 5. 第 3 步：更新手册里的现状

只改第 1 节「当前状态」表的三行，数字取第 2 步 `npm pack` 的输出：

| 行 | 改成 |
|---|---|
| 已发布最新版 | 发布成功后再改成 `X.Y.Z`（第 9 步） |
| 两处版本号 | `` `plugin/package.json` = X.Y.Z，`plugin/client.js` 的 `PLUGIN_VERSION` 同步 `` |
| 打包产物 | `` 9 个文件、约 NNN.N kB（解压约 NNN.N kB） ``，取 `size` / `unpackedSize` 除以 1000、保留一位小数 |

逐版本「这一版做了什么」不再写进文档：CHANGELOG 是唯一出处，GitHub Release 正文由它派生（第 9 步）。
文档版在提交信息与 release 正文里写明「插件代码与上一版相同」，方便以后回溯。

---

## 6. 第 4 步：文档与截图（三处）

改动文档时，三个文件都要看一遍：

| 文件 | 读者 | 图片写法 |
|---|---|---|
| `README.md` | GitHub 英文 | `docs/images/xxx.png` |
| `README.zh.md` | GitHub 中文 | `docs/images/xxx.png`（同一批图即可；另有纯中文截图时存成 `xxx-zh.png`） |
| `plugin/README.md` | **npm 页面**、包内 | `https://raw.githubusercontent.com/Ganttfly/dsh-prompt-pool/main/docs/images/xxx.png` |

截图规则：

- 原图放 `docs/images/`，命名带含义（`annotate-and-review.png`、`prompts-and-queue.png`、`help-card.zh.png`）；
- 面板截图先裁到只留面板，背景透明或统一底色，宽度 500–1300 px；
- **换图不要原地覆盖同名文件**：`raw.githubusercontent.com` 会按路径缓存，覆盖后可能几天都还是旧图
  （2.2.0 就踩过，最后靠 `git mv` 改名解决）。要换就换个文件名，再改引用。
- 加完图立刻验一次 URL 能取到且字节数对：

```powershell
$u = 'https://raw.githubusercontent.com/Ganttfly/dsh-prompt-pool/main/docs/images/help-card.zh.png'
$r = Invoke-WebRequest -Uri $u -UseBasicParsing -Method Head
"$($r.StatusCode) $($r.Headers['Content-Length'])"
```

截图不要放进 npm 包：`files` 白名单只有 `index.js / client.js / cordis.patch.yml / locale/*.json / icon.svg`，
README 与 LICENSE 由 npm 自动带上，`docs/` 永远不会进 tarball。

---

## 7. 第 5–6 步：检查、提交、推

```powershell
cd D:\Hotpot\dsh-prompt-pool
npm run check          # 期望： [ok] lint passed / [ok] 30 scripts passed
git status -sb
git add CHANGELOG.md docs/RELEASE.md README.md README.zh.md plugin/README.md plugin/package.json plugin/client.js docs/images
git commit -F $env:TEMP\pp_release_msg.txt    # 先写文件，见下
git push origin main
```

提交信息模板（写进临时文件，`Set-Content -Encoding UTF8`）：

```
chore(release): X.Y.Z

一句话说清这个版本的内容；文档版写 docs-only。
```

`chore(release):` 前缀是固定的，`git log --oneline | Select-String chore` 时一眼能捞出所有发版点。
提交后 GitHub 会跑 `.github/workflows/ci.yml`（`npm run check`），等下一条命令前顺手看一眼有没有红。

**不要提交 `design/`、`_shots/`、`_ref/`、`asar-files.tsv`、`*.tgz`** —— 都在 `.gitignore` 里，
其中 `design/` 是 2026-11-30 起才忽略的：图标成品已移到 `docs/brand/`，草稿留在本地。

---

## 8. 第 7–8 步：发布并等传播

```powershell
cd D:\Hotpot\dsh-prompt-pool\plugin
npm publish --access public --registry=https://registry.npmjs.org
```

成功输出里有 `+ dsh-prompt-pool@X.Y.Z`、`package size`、`shasum`、`total files: 9`。

然后轮询，等到版本能被 `npm view` 查到再往下走（tag 与 release 的正文要用这个 gitHead 对账）：

```powershell
$ver = '2.2.3'
for ($i = 0; $i -lt 40; $i++) {
  $v = npm view dsh-prompt-pool@$ver version gitHead --registry=https://registry.npmjs.org 2>$null
  if ($LASTEXITCODE -eq 0 -and $v) { $v; break }
  Start-Sleep -Seconds 15
}
```

传播实测 **1–6 分钟**，期间 `npm view` 会返回 404、`latest` 还是上一版，都属于正常，不要重复 publish
（同版本号无法覆盖，只会报 403）。

---

## 9. 第 9–10 步：tag 与 GitHub Release

```powershell
cd D:\Hotpot\dsh-prompt-pool
git tag vX.Y.Z <刚才的提交>
git push origin vX.Y.Z
```

用轻量 tag（`git tag` 不带 `-a`）。要不要写注释 tag 都行，但**不要用 `-a -m "多行"`**：
PowerShell 传多行消息会报 `error: unknown switch ' '`，要写就用 `-F 文件`。

Release 通过 REST API 建（没有 `gh`）。外层的四反引号是为了容纳里面那段安装命令的三反引号：

````powershell
$cred = "protocol=https`nhost=github.com`n`n" | git credential fill
$tok  = (($cred -split "`n" | Where-Object { $_ -like 'password=*' }) -replace '^password=','')
$H = @{ Authorization = "Bearer $tok"; Accept = 'application/vnd.github+json'
        'X-GitHub-Api-Version' = '2022-11-28'; 'User-Agent' = 'dsh-prompt-pool' }

# 正文用「单引号 here-string」写：反引号不会被当成转义，``` 能原样保留。
# 需要插值的地方留占位符，写完再 Replace。
$body = @'
这个版本做了什么。

### Install

```
dsh plugin add dsh-prompt-pool --profile <profile>
```

**Full changelog:** __COMPARE__
'@
$body = $body.Replace('__COMPARE__', "https://github.com/Ganttfly/dsh-prompt-pool/compare/vPREV...vX.Y.Z")

$payload = @{
  tag_name   = 'vX.Y.Z'
  name       = 'X.Y.Z — 一句话标题'
  body       = $body
  draft      = $false
  prerelease = $false
  make_latest = 'true'          # 必须是字符串
} | ConvertTo-Json -Depth 3

$resp = Invoke-WebRequest -Uri 'https://api.github.com/repos/Ganttfly/dsh-prompt-pool/releases' `
        -Headers $H -Method Post -Body $payload -ContentType 'application/json' -SkipHttpErrorCheck
"status=$($resp.StatusCode)"
if ($resp.StatusCode -eq 201) { ($resp.Content | ConvertFrom-Json).html_url } else { $resp.Content }
````

两个会踩的 422：

| 报错 | 原因 | 做法 |
|---|---|---|
| `for 'properties/make_latest', true is not a string` | 传了布尔 | `make_latest = 'true'` |
| `{"field":"target_commitish","code":"invalid"}` | 传了短 SHA | 干脆不传，tag 已经推上去了 |

匿名调 api.github.com 会限流（`API rate limit exceeded for ...`），所以 token 必须带。

用 `-SkipHttpErrorCheck` 而不是 `try/catch`：PowerShell 7 的异常里拿不到响应体，
看不到 GitHub 的真实错误，只能在 422 面前瞎猜。

---

## 10. 第 11–12 步：验包与核对

```powershell
$tmp = Join-Path $env:TEMP 'pp_verify.tgz'
Invoke-WebRequest -Uri 'https://registry.npmjs.org/dsh-prompt-pool/-/dsh-prompt-pool-X.Y.Z.tgz' -OutFile $tmp -UseBasicParsing
$dir = Join-Path $env:TEMP 'pp_verify'
Remove-Item -Recurse -Force $dir -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Path $dir | Out-Null
tar -xzf $tmp -C $dir
Get-ChildItem $dir\package -Recurse -File | ForEach-Object { $_.FullName.Replace("$dir\package\", '') }
```

核对清单：

- [ ] tarball 里正好 9 项：`LICENSE`、`README.md`、`client.js`、`cordis.patch.yml`、`icon.svg`、
      `index.js`、`locale/en.json`、`locale/zh.json`、`package.json`
- [ ] `package/client.js` 里的 `PLUGIN_VERSION` 是新版本
- [ ] `package/README.md` 里有这次改的文案 / 图片（**这条不通过就是 2.2.1 那种白发行**）
- [ ] `https://registry.npmjs.org/dsh-prompt-pool` 的 `dist-tags.latest` 是新版本，`readme` 字段含新内容
- [ ] `https://github.com/Ganttfly/dsh-prompt-pool/releases/tag/vX.Y.Z` 能打开，`make_latest` 生效
- [ ] npm 包页面 `https://www.npmjs.com/package/dsh-prompt-pool` 显示新 README 与图片

`readme` 字段是 CDN 缓存的，刚发布时可能还留着上一版；加个 `?cb=<guid>` 再取一次就能看到真实值：

```powershell
$fresh = Invoke-RestMethod -Uri ("https://registry.npmjs.org/dsh-prompt-pool?cb=" + [guid]::NewGuid()) -Headers @{Accept='application/json'}
$fresh.readme.Length
```

---

## 11. 市场同步

两个市场，机制完全不同，都**不需要在发版时手动做**，但要知道为什么。

**dshfind（`dshfind.com`，DSH 官方目录服务）**

- 每日自动抓 npm，条件只有一个：包已发布、`repository` 指向 GitHub 仓库；
- 安装命令是每天 `probe:install` 探测后生成的，**解析 `latest`**，所以用户永远装到最新版；
- 页面上显示的「版本」来自探测快照，可能滞后 7 天。滞后不是故障，也不必催——
  真要催，在 `hikariming/dshfind` 的 issue 里请维护者跑
  `pnpm probe:install --only Ganttfly/dsh-prompt-pool`。

**awesome-dsh-plugin（应用内「插件市场」页的数据源）**

应用里那个市场是第三方插件 `@gausszhou/dsh-market`，打开时实时拉
`https://awesome-dsh-plugin.com/plugins.json`（约 19 MB，1.3 万条）。收录靠 PR，不靠抓取。

我们已经在 `awesome-dsh-plugin/awesome-dsh-plugin` 的 **PR #19903** 里加了条目，两个检查
（`PR check` / `Submission gate`）都过了，**已于 2026-11-30 合并**。市场页当天就能搜到，`plugins.json`
里的条目是 `name: dsh-prompt-pool#plugin`、`category: ui`、
`install: dsh plugin --profile web add dsh-prompt-pool`、`added: 2026-11-30`；卡片上的版本号来自他们最近
一次构建，会比 npm 的 `latest` 慢一两天，但那条安装命令解析的是 `latest`，装的永远是最新版。
条目文件在 `data/plugins/Ganttfly__dsh-prompt-pool--plugin.yml`：

```yaml
url: https://github.com/Ganttfly/dsh-prompt-pool/tree/main/plugin
name: Ganttfly/dsh-prompt-pool#plugin
category: ui
icon: https://raw.githubusercontent.com/Ganttfly/dsh-prompt-pool/main/docs/brand/png/queue-mark-256.png
description:
  en: '...'
  zh: '...'
```

只有这五个字段变的时候才需要改条目（描述、图标、分类、URL），**npm 版本变化不用改**——
卡片上的安装命令会解析 npm 的 `latest`。

需要改时：**不要再往那条已合并的分支上推**。从 `Ganttfly/awesome-dsh-plugin` 的 `main` 重新拉分支、只改这
一个文件、开新 PR（他们的 CI 一次约 50 分钟，动之前先确认真要改）。

条目被拒的常见原因，来自他们的 `scripts/check-submission.mjs`：

1. `url` 指向仓库根，而 `dsh.bundle` 在子目录 —— 必须写成 `.../tree/<branch>/<dir>`，
   `name` 写成 `repo#dir`，文件名保持不变（`<owner>__<repo>--<path>.yml`）；
2. 仓库创建不到 1 天（`MIN_AGE_DAYS = 1`）；
3. 描述里出现 `: `（冒号加空格）没加引号 —— YAML 会解析错；
4. `icon` 用了 SVG —— 只收 png/jpg/webp 光栅图。

---

## 12. 补救

**发错了内容，但已经 publish。** 同版本号不能覆盖，只能发下一个 patch，并在 CHANGELOG 里写清
「X.Y.Z 漏了什么、本版补上」。2.2.1 就是漏了 `plugin/README.md`，一小时内补了 2.2.2。

**tag 打错了。** 先删 release，再删 tag，重打：

```powershell
# release 用 DELETE /repos/Ganttfly/dsh-prompt-pool/releases/<id>
git push --delete origin vX.Y.Z
git tag -d vX.Y.Z
```

**publish 发到了镜像站。** npmmirror 是只读镜像，发上去也没用；用 `--registry=https://registry.npmjs.org`
重发，版本号必须没被官方源占用过。

**发布后 CI 红了。** 不影响已发布的包，但下一个版本前必须修掉——`ci.yml` 跑的就是 `npm run check`。

---

## 13. 常见故障

| 现象 | 原因 | 做法 |
|---|---|---|
| `fatal: Unable to create '.../.git/index.lock': Permission denied` | 在受限沙箱里跑 git | 换到完整文件权限再执行，或先确认没有残留 lock 文件 |
| `fatal: could not read Username for 'https://github.com'` | git 的凭据助手起不来（沙箱挡了子进程管道） | 同上，提权运行；不要改成在 URL 里塞 token |
| 包发到了 npmmirror | 缺 `--registry` | 加 `--registry=https://registry.npmjs.org` 重发 |
| `npm view` 一直 404 | 传播没完成 | 等 5 分钟再查，不要重发 |
| npm 页面 README 没变 | 只改了根 README | 改 `plugin/README.md` 并发下一个 patch |
| raw 图片还是旧的 | 路径缓存 | 换文件名（`git mv`）再引用 |
| 市场页搜不到 | 条目没收录，或分支未合并 | 看 awesome-dsh-plugin 的 PR 状态 |
| dshfind 显示旧版本 | 7 天探测周期 | 不用管，安装命令走 `latest` |
| npm 搜索搜不到 | 新包 `searchScore` 为 0，要靠下载量 | 只能等；分享直链，不要反复重发 |

---

## 14. 版本历史

| 版本 | 日期 | 内容 |
|---|---|---|
| 1.0.0 – 1.4.1 | 2026-11-10 → 11-16 | 见 CHANGELOG；1.5.0 / 2.0.0 / 2.1.0 只在本地产出，未发布 |
| 2.2.0 | 2026-11-27 | 三个目的地、批注、发送队列、设置合并；首个 2.x 正式版 |
| 2.2.1 | 2026-11-30 | 仓库 README 加说明卡（npm 页面没变，见 §0 规则 2） |
| 2.2.2 | 2026-11-30 | `plugin/README.md` 加说明卡，npm 页面更新 |
| 2.2.3 | 待发 | 唯一发版手册（`PUBLISHING.md` 合并进来）；提示词两条出口（逐条入队 / 汇总成一条）、队列按工作区且每个工作区最多 20 条（状态行显示 N / 20，队列头可收起/展开）、底部单壳（状态行 + 队列 + 输入框）、三个保留开关默认关；提示词页与批注页都改为默认单条 + 页头「多选」按钮；批注页改用同一块壳，删「汇总批注」卡与 `compose-notes`，勾选驱动编号提示词，行内去向与单条插入 |

---

## 附录 A：清单字段与发布资源

`plugin/package.json` 的字段只在**改清单**时才需要看，但每一个都有明确作用：

| 字段 | 作用 | 缺失的后果 |
|---|---|---|
| `private: false` | 允许发布 | npm 直接拒绝 |
| `license` | 声明代码可用范围 | 默认「保留所有权利」，别人不敢用 |
| `author` | 插件列表与市场展示作者 | 来源不可追溯 |
| `repository` | npm ↔ GitHub 互指，市场收录的硬条件 | 不被 dshfind 收录 |
| `homepage` / `bugs` | npm 页面的主页与反馈入口 | 用户找不到提 issue 的地方 |
| `keywords` | npm 站内搜索权重 | 命中率下降 |
| `engines.node` | 声明 Node 版本 | 低版本环境装上也跑不了 |
| `engines.dsh` | 宿主版本下限，插件管理器据此判兼容 | 旧版 DSH 装上后可能白屏或报错 |

**保留不动**：`type: module`、`icon`、`exports`、`files`、`dsh.bundle.patch`、`dsh.client`（`platform: web`、`inject`）。`dsh.manifestVersion: 1` 属可选显式声明。

**根清单**：`D:\Hotpot\dsh-prompt-pool\package.json` 是 `private: true` 的 workspace 壳，只用于跑测试，不要发布它。
它必须保留 `"workspaces": ["plugin"]` —— dshfind 从根清单开始探测，没有这行就看不到 `plugin/` 里的 `dsh.bundle`，
条目会被判成不可安装、`is_plugin` 留空。

**发布资源**：`plugin/locale/zh.json` 的 `meta.title` = 「提示池」、`meta.description` 写清能力，`en.json` 对应英文；
`plugin/icon.svg` 必须是自有或可再分发素材、不超过 256 KiB；`files` 要包含 `locale/*.json` 与 `icon.svg`。
缺了会回退到包名与默认图，插件列表里看起来像半成品。

验收：`npm pkg get name version license repository engines` 输出符合预期。

---

## 附录 B：打包与干净 profile 验收

`files` 是白名单，当前五项：`index.js`、`client.js`、`cordis.patch.yml`、`locale/*.json`、`icon.svg`。
npm 另外自动带上 `package.json`、`README.md`、`LICENSE`，所以 tarball 固定 9 个文件；`docs/` 永远不进包，
README 里的图靠 raw URL 引用。白名单漏写会让装上的包缺文件（没有 locale 就没有标题），写多了会把截图和脚本打进包。

**什么时候跑干净 profile 验收**：动过 `files`、依赖、图标、locale、`cordis.patch.yml` 或 `dsh.client` 时必跑；
纯文档版可以跳过——tarball 除 README 外与上一版相同，核对一下 tarball 内容就够。

```powershell
cd D:\Hotpot\dsh-prompt-pool\plugin
npm pack                                    # 产出 dsh-prompt-pool-X.Y.Z.tgz
dsh plugin add <tgz 的绝对路径> --profile scratch
```

启动该 profile，在「设置 → 插件」里启用 bundle，然后逐项过：

- [ ] 输入框右侧出现「提示池」按钮；有队列时变蓝并带数字
- [ ] 面板三个目的地都在：批注 / 提示词 / 共享池
- [ ] 提示词页：搜索、分组 chip、行内行操作（插入 / 加入待发送队列 / 复制 / 删除）、底部常开卡（状态行 + 队列 + 输入框）
- [ ] 提示词页页头只有「多选」：默认单条、行首没有勾选框；按下才出现勾选框，按钮换成「退出多选 / 全选 / 清空选择」；退出后勾选清空、勾选框收起；切换工作区回到单条
- [ ] 右侧栏「＋」里出现「提示池」；关掉 `dsh-better-sidebar` 仍然可用
- [ ] 批注：划词右键「+批注」、连续点选、类型与长度上限、单条态行内编辑 / 定位 / 插入 / 存为提示词
- [ ] 菜单项与输入栏 chip 都叫「开始段落批注」：默认单条，行内动作全在；输入栏「存为提示词」左边是这颗带指针图标的 chip，点它开始拾取、拾取中改为「结束段落批注」；页头默认只有「多选」，按下换成「退出多选 / 全选 / 清空选择」才有勾选框，行内动作收起；两者互斥，不同时显示
- [ ] 一键汇总：勾中的批注直接编进底部输入栏（带编号分段），改勾选或「先出方案 / 立即实施」时正文同步变；
      手改过只提示「重新生成」；「存为提示词」存一条普通提示词，「发送」直接发出，发送后栏与勾选清空
- [ ] 批注页底部不再有「汇总批注」卡、取消、收起与拖高；输入栏不显示队列；单条态「插入」只把这一条放进栏里
      并把焦点落到它，栏里不再追加整批
- [ ] 输入栏左下角「＋」可添加图片：缩略图排在框内正文下方，可点开预览、点 ✕ 删除；图片随发送 / 加入队列 /
      存为提示词一起走；超过 6 张只提示、不报错
- [ ] 提示词页底部是一张常开的卡：状态行（待发送 N / 20 条 / 工作区 / 清空 / 发送 / 收展箭头）、逐行队列（可折叠）、输入框、动作行
- [ ] 点「多选」后，勾中的行按列表顺序编进框里，行内各自出现「先出方案 / 立即实施」，切换时正文与开场白
      同步变；手改过之后只提示「重新生成」，不覆盖手写的字
- [ ] 框下的队列图标把框里那批折成一条并清空框与勾选；「发送」直接发出；「存为提示词」落成一条新提示词；
      失败时条目留在队列里
- [ ] 三个保留开关（插入 / 加入队列 / 发送）默认关闭，每个动作当场从池里删并给撤销；旧配置迁出时按保留处理
- [ ] 队列：只能逐条发送、没有合并、队列行没有复制；停止与锁定可用；空队列只剩状态行
- [ ] 设置：单页读完（批注保留三开关 + 提示词三个保留开关 + 分组顺序与内置词重置），改动立即生效
- [ ] 中英文各看一次：目的地名、面板、说明卡、内置种子一起变
- [ ] 插件列表显示「提示池 / Prompt pool」+ 图标 + 描述
- [ ] 卸载 bundle：无报错，数据留存符合 README


**为什么本机测不出来**：本机 profile 是 junction 链到源码目录的，`files` 白名单、打包后的相对路径、
干净环境下的图标与 locale 全被绕过，「本机能跑」不等于「装上能跑」。

---

## 附录 C：维护

- **版本纪律**：每次修复 bump patch；两处版本号由 `tools/smoke.js` 强制一致。
- **DSH 升级后**：重跑 `node tools/smoke.js`、`node tools/render-smoke.js` 与 `tools/verify/*.js`（逐个 `node`），
  再更新 README 的兼容性一行与 `engines.dsh`。
- **数据兼容**：改存储结构要 bump `POOL_VERSION`，并想清楚旧数据是迁移还是重置——现在小于当前版本会重置为种子，
  迁移前先确认不会让用户丢数据。
- **反馈入口**：README 里指向 GitHub issues。
- **市场**：dshfind 每日探测 `latest`，发布后一天内自己跟上；awesome-dsh-plugin 是 PR 制的，条目在
  `data/plugins/<owner>__<repo>.yml`（子包用 `--<dir>` 后缀、`url` 指向 `tree/<branch>/<dir>`），合并后一天内生效。

---

## 一页清单

复制到 issue / 提交信息里逐项打勾：

```
[ ] 版本号两处改成 X.Y.Z，smoke 能过
[ ] CHANGELOG 新段落 + 底部链接区
[ ] §1 现状表三行更新，数字来自 npm pack
[ ] README.md / README.zh.md / plugin/README.md 三处同步
[ ] 新图放 docs/images/，raw URL 验证 200
[ ] npm run check 全绿
[ ] commit chore(release): X.Y.Z，push main
[ ] npm publish --access public --registry=https://registry.npmjs.org
[ ] 轮询 npm view 到版本 + gitHead
[ ] git tag vX.Y.Z + push
[ ] GitHub Release（make_latest 用字符串）
[ ] 下载 tarball 核对 9 文件 + PLUGIN_VERSION + README
[ ] 核对 npm 页面、release 页面
```
