# 《一气呵成 · In One Breath》

A cinematic motion study created with
**境 JING — Chinese Aesthetic Intelligence**

> 气韵为骨 · 法度为器

**15 秒电影感动态研究（cinematic motion study）** — 1920×1080 · 60 fps · H.264 + AAC · 13 MB · 80 BPM

> 整片只有一根线，从头到尾不断开：弦 → 山 → 水 → 风 → 烟 → 云 → 光 → 圆 → 印。
> 一气呵成，是一口气、一笔、一个镜头。

成片：[`out/qi-showreel.mp4`](out/qi-showreel.mp4)　海报帧：[`out/poster.jpg`](out/poster.jpg)　联系表：[`out/contact-sheet.jpg`](out/contact-sheet.jpg)

画面、声音全部由代码生成：没有素材库、没有采样、没有 AI 生图。
每一帧都是 `t → 画面` 的纯函数，可以任意帧单独重渲。

---

## 分镜（起承转合，5 小节 × 4 拍 = 15.0 s）

| 时间 | 拍 | 段落 | 画面 | 声音 | 展示的动效能力 |
|---|---|---|---|---|---|
| 0.00–2.25 | 1–3 | **起 · 弦** | 一根光线被"画"出，被拨动，分裂成五根弦：宫商角徵羽 | 划线声 → 古筝 D3 → 五声音阶依次拨响 | 线条生长、弦振动物理（随拨弦点变化的模态）、排版入场 |
| 2.25–6.00 | 4–8 | **承 · 山** | 古筝刮奏扫过五弦，弦变成五层山脊；**阴阳翻转**：墨夜→宣纸；标题「气韵生动」竖排入场；金色 S 形河引入纵深；推镜、俯冲 | 刮奏 → 太鼓落拍、律动进入、低音 | 形状变形、2.5D 视差推镜、水墨着色器、遮罩揭示、径向模糊 |
| 6.00–9.00 | 9–12 | **转 · 水 风 烟** | 跳进河里：河由上千根流线组成；一阵风卷出涡旋；一滴光落下激起涟漪；流线旋转成上升的烟 | 梆子十六分、水滴、风声、古筝滑音、上升音 | 程序化流场、涡旋与涟漪形变、匹配剪辑 |
| 9.00–10.50 | 13–14 | **转 · 云 光**（60 % 高潮） | 冲入云海，云开月现，体积光 | 大鼓 + 锣 + 古筝摇指 | 分层体积云、光照、God rays、高潮镜头冲击 |
| 10.50–12.00 | 15–16 | **势** | 五个字「云 水 烟 风 光」以加速剪辑闪现，每字内部是对应的运动纹理，最后坍缩成一点 | 五声音阶回升（呼应开头），每字一记 | 动态字体、文字作遮罩、加速剪辑（末尾加速收束） |
| 12.00–15.00 | 17–20 | **合 · 圆 印**（80 % 高潮） | 那一点炸开成一笔飞白圆；题款「一气呵成」（作品名）+ 白文朱砂印「境」落下；落款：境 JING · Chinese Aesthetic Intelligence · 气韵为骨 · 法度为器 | 最大一击 + 锣，印章木声，古筝琶音收尾 | 笔刷描边（飞白）、落印冲击、落款收尾 |

角标 HUD 全程显示：章节、时间码、**节拍刻度**（20 格，随音乐跳动）——提醒观者：每一个动作都落在拍子上。

## 本 Skill 如何驱动这支片子

不是"给片子贴中国元素"，而是用仓库里的引擎和规则做决策，最后再用引擎验收：

| 规则 / 引擎 | 在片中的落实 |
|---|---|
| `guidelines/color.md` 五方正色 + 君臣佐使 | 全片只有 7 个色（`src/palette.js`）。场景着色器**只输出"量"**（墨/金/雾/印），后期再映射到色板——不在色板里的颜色在架构上就不可能出现 |
| 冷场暖点 C1 · 朱红 ≤ 2 % | 全片唯一的朱红是结尾那方印（实测见下） |
| 金色节制 ≤ 18 % | 金只做光：笔尖、河、光束 |
| `guidelines/motion.md` 禁 linear / bounce | 所有运动都是 cubic-bezier（`src/ease.js`），包括规则推荐的 `cubic-bezier(0.4, 0, 0.2, 1)` |
| 五种东方运动原型 云水烟风光 | 第三、四、五段正是这五种运动 |
| S 形引导线、三远法 | 金色河从前景蜿蜒入深处（深远）；水流横向（平远）；烟纵向上升（高远） |
| 近山浓墨实、远山淡墨虚；虚实比 ≥ 50 % | 五层山按深度递减墨色，山脚化入雾 |
| `guidelines/taboo.md` 禁毛笔字标题、纹样边框 | 标题用宋体（Noto Serif SC），无祥云/回纹；印是"功能性开口"而非装饰 |
| `video-motion-engine` BPM 60–90、情绪峰值 60 %/80 % | 80 BPM（以十六分音符制造速度感，而不是提高速度）；两个高潮恰好在 9.0 s 和 12.0 s |
| 胶片颗粒 3–6 % | 3.4 % 颗粒，暗部更重 |

### 验收（`node showreel/qa.mjs`）

```
color      PASS  score 10/10  avg S 41%  no violations
measured   60 frames @4fps  gold 0.04% (cap 18%)  seal 0.008% (cap 2%)  mean S 23% (cap 50%)
cliché     PASS  score 0.10 (0 = none)  types: none
motion     REVIEW  score 82  (excellent)
overall    PASS  89/100  level: authentic
```

引擎提示的两处偏差是**有意为之**，如实记录：

- **平均镜头 2.5 s < 3 s**：这是一支 15 秒的"动感十足"作品集样片，不是 24 秒的冥想短片。处理方式是遵循引擎的另一条规则——"末尾加速收束"——把加速放在第五段（镜头从 0.375 s 压到 0.1875 s），其余段落保持整拍呼吸。
- **暖金占比 15 % < 80 %**：引擎的这条阈值来自暖金基调的 case_01；本片采用色彩规则中的"暗调月照 / 冷场暖点"方案（冷主暖点 9:1），两条规则在这里冲突，以 `guidelines/color.md` 原文为准。
- 交互语义维度偏低：视频没有交互，属预期。

## 渲染

依赖：Node ≥ 18、ffmpeg、Playwright（Chromium）。无需 GPU（SwiftShader 软件渲染约 3 s/帧）。

```bash
node showreel/audio/synth.mjs              # 生成配乐 → out/soundtrack.wav
node showreel/render.mjs                   # 900 帧 → out/qi-showreel.mp4（含混音）
node showreel/render.mjs --stills 3.3,12.9 # 单帧检查
node showreel/qa.mjs                       # 用本仓库引擎验收
```

实时预览（有 GPU 的浏览器）：在 `showreel/` 下起一个静态服务器，打开 `index.html?play`，点击画面开始（带声音）。

## 文件

| 路径 | 内容 |
|---|---|
| `src/score.js` | 节拍网格与所有提示点——画面与声音共用的唯一时间源 |
| `src/timeline.js` | 编排：时间 → uniforms + 文字/印章/HUD 叠层 |
| `src/shaders.js` | 场景着色器（弦/山/流场/云/字/圆）与后期（色板映射、阴阳翻转、径向模糊、光束、辉光、颗粒） |
| `src/ease.js` · `src/palette.js` · `src/gl.js` | 缓动曲线、色板、WebGL2 工具 |
| `audio/synth.mjs` | 程序化配乐：Karplus–Strong 古筝、太鼓、梆子、拍板、锣、低音、风声、混响 |
| `render.mjs` · `qa.mjs` | 逐帧渲染编码 · 引擎验收 |
| `fonts/` | 子集化字体（Noto Serif SC、Cormorant Garamond、JetBrains Mono，均为 SIL OFL 1.1，许可证随附） |

## 出品与开发记录

- 画面署名（落款）：**境 JING — Chinese Aesthetic Intelligence**，即本仓库的中式美学 Skill。
- 开发记录：渲染器、着色器与配乐由 Claude（Claude Code）在本 Skill 的规则约束下编写；Claude 不作为片中的视觉署名出现。
