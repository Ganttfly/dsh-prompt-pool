# Queue Mark / 队列标

提示池（Prompt Pool）的图标：三条提示排成队列，中间一条被选中，右侧一个 chevron 指向下一格。没有底板，没有水池，没有鱼。

几何、色值与使用规则见 [queue-mark-spec.md](queue-mark-spec.md)。

## 文件

| 文件 | 用途 |
| --- | --- |
| `queue-mark.svg` | 主标，64 grid，透明，浅底 |
| `queue-mark-dark.svg` | 深底版，未选中的提示条与 chevron 用骨白 |
| `queue-mark-16.svg` | 16px 浅底光学微调版：横杠加厚、安全边缩小、不画 chevron |
| `queue-mark-16-dark.svg` | 16px 深底版 |
| `queue-mark-mono.svg` | 单色版，全部走 `currentColor` |
| `queue-mark-16-mono.svg` | 16px 单色版 |
| `queue-mark.ico` | 多尺寸 favicon（16 / 32 / 48 / 256） |
| `png/queue-mark-{16,24,32,44,48,64,128,256,512,1024}.png` | 浅底透明 PNG |
| `png/queue-mark-dark-{32,64,128,256}.png` | 深底透明 PNG |
| `png/queue-mark-16-{dark,mono}.png`、`png/queue-mark-mono-256.png` | 16px 与单色 PNG |
| `queue-mark-spec.md` | 几何、色值、尺寸规则与取舍记录 |

所有 PNG 均为 RGBA、透明外缘。主标在 64 grid 内留约 5.6 单位安全边。

## 尺寸

| 尺寸 | 使用文件 | 说明 |
| --- | --- | --- |
| 128–24 | `queue-mark.svg` | 完整主标：三条横杠 + 单一 chevron |
| 深底 | `queue-mark-dark.svg` | chevron 与未选中条用骨白 |
| 16 | `queue-mark-16.svg` | 边距更小、横杠更厚、无 chevron（16px 画箭头会读成播放键） |
| 单色 | `queue-mark-mono*.svg` | 印刷 / CSS 着色场景 |

## 色

| Token | Hex | 用途 |
| --- | --- | --- |
| Ink | #16211F | 浅底未选中的横杠 / 选中条描边 / chevron |
| Bone | #F4EBDD | 深底未选中的横杠 / 深底 chevron |
| Signal | #C8FA42 | 选中横杠 |

不用渐变、阴影、描边光效。浅底选中条只加一道 1.75 单位墨线；深底不加。

## 插件内的实现

仓库里另有两份代码侧的实现，改动其中一处时请对照本目录：

- `plugin/icon.svg` —— npm 包与设置页里的插件图标，64×64 自包含，用 `prefers-color-scheme` 在浅底墨色 / 深底骨白之间切换。
- `plugin/client.js` 的 `PromptPoolIcon`（12–17px inline，只画三条 `currentColor` 横杠）与 `PromptPoolBrandMark`（20px 触发器用紧凑三杠 + chevron，44px 面板头用完整三杠 + chevron）。

## 取舍

- **D（当前）**：只有 chevron，没有尾巴。44 / 20 都不会变成播放键，整体最安静；代价是语义更接近“下一格”，不是“发射”。
- **B（备选，未采用）**：细线开口箭头保留尾巴，300 / 96 更像“送出去”，但 44px 仍有轻微机械感。
- **A / C（否决）**：A 的 4.53 笔画在 44px 像黑色播放键；C 的实心头在 44px 太小、像针。
- 左侧导轨只在 96px 成立，44 / 20 会退成杂线，因此不做第二套几何。
- 更早的水池 / 鱼 / 游泳者方案与深色底板（tile）版本均已作废，不在本目录保留。
