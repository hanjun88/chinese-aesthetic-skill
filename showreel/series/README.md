# 七则 · Seven Studies in Motion

七段 15 秒动态图形，七种风格，合成一支作品集样片。
每一段讲一个仓库能力，每一个屏幕上的数字都来自真实运行这两个仓库：

- [`hanjun88/chinese-aesthetic-skill`](https://github.com/hanjun88/chinese-aesthetic-skill) — 境 JING，中式美学决策引擎
- [`hanjun88/design-compiler`](https://github.com/hanjun88/design-compiler) — 确定性设计编译器

成片：[`out/seven-studies.mp4`](out/seven-studies.mp4)（片头 3 s + 7 × 15 s + 片尾 4 s = 112 s · 1920×1080 · 60 fps）
联系表：[`out/contact-sheet.jpg`](out/contact-sheet.jpg)　海报：[`out/poster.jpg`](out/poster.jpg)

| # | 片名 | 风格 | BPM | 讲的是什么 | 数据来源（真实运行） |
|---|---|---|---|---|---|
| 01 | 一气呵成 | 水墨电影感 · WebGL2 着色器 | 80 | 一根线贯穿全片：弦→山→水→风→烟→云→光→圆→印 | 动势规则、色板映射（见 [`../README.md`](../README.md)） |
| 02 | 五方正色 | 瑞士平面几何 | 120 | 五方五行、君臣佐使 70:20:10、六套预设逐一过校验 | `colorEngine` — 六套预设与其真实校验结果；**宫殿·昼 自己没过自己的校验**（平均饱和度 66% > 60%），片中如实显示 FAIL |
| 03 | 反俗套 | 故障 / 粗野主义拆解 | 128 | 一张国潮/AI国风海报被扫描、标出 9 条违规、逐项拆掉，重建为留白构图 | `detectCliches()` 9 条违规原文；`assessChineseness()` 12 → 81（not-chinese → master），十维逐项对比 |
| 04 | 营造法式 | 蓝图制图 | 96 | 中轴、方五斜七 √2 作图、五开间（明间 499 / 次间 355）、三段式 1:2:1.5、出檐 0.45、前庭→中殿→后堂 | `spatialEngine`、`proportionEngine`；宫殿预设虚实比 0.40 的引擎建议也如实显示 |
| 05 | 编译 | 终端 / 数据流 | 128 | G1 数据门禁（先 BLOCKED_DATA 再通过）→ G2 → G3（ACCEPTED，及无 WebGL2 时的 BLOCKED_ENV）→ 执行计划 → SHA-256 哈希链 → 软件光栅器出图 → 跑两次字节级一致 | `DesignCompiler.compile()` 四种结局、`PipelineRunner`、`SoftwareRenderer` 两次渲染 renderHash 相同 `0e8385ff…` |
| 06 | 八维 | 纸雕层叠 | 96 | 两层评估：6 项机器断言 → 8 维语义裁决；机器 6/6 PASS，语义却判「计白当黑」FAIL | design-compiler `evaluateMachineAssertions()` + `evaluateSemanticDimensions()`，以其自带 step6-a 证据运行：5 PASS / 2 INCONCLUSIVE / 1 FAIL，裁决理由为评估器原文 |
| 07 | 境 × 编译 | 动态字体蒙太奇 | 128 | 关键词与数字踩拍，前六段画面闪回，两个仓库连成一根线，收成一个圆 | 引擎 10 个、引擎测试 112、契约测试 203、ABI 门禁 18/18（见 `data/facts.json`） |

## 真实数据

`data/` 下的 JSON 全部由脚本生成，不手填：

```bash
node showreel/series/data/extract-skill.mjs                       # → data/skill.json（本仓库 10 个引擎）
cd ../design-compiler && npm install
npx ts-node --transpile-only --skipProject --ignore-diagnostics 5107 \
  -O '{"module":"commonjs","esModuleInterop":true}' \
  ../chinese-aesthetic-skill/showreel/series/data/extract-compiler.cts . ../chinese-aesthetic-skill/showreel/series/data
#   → data/compiler.json + render-*.rgba（再用 ffmpeg 转 png）
#   extract-matrix.cts 同法 → data/matrix.json
```

`data/facts.json` 里每个数字都附了产生它的命令。

## 渲染

```bash
python3 -I showreel/series/fonts/build_fonts.py <fontsource 包目录>   # 按片中实际用到的字切字体子集
node showreel/series/audio/films.mjs f2 f3 f4 f5 f6 f7 title slate   # 程序化配乐
node showreel/series/render.mjs --film f3                            # 单片 → out/f3.mp4（07 需要先有 out/thumbs/）
node showreel/series/compile.mjs                                     # 合成 → out/seven-studies.mp4
```

02–07 用 Canvas2D 逐帧绘制（无头 Chromium，约 0.25–0.45 s/帧），01 是 WebGL2 着色器管线。
所有画面都是 `t → 画面` 的纯函数；声音同样全部程序合成（古筝 Karplus–Strong、太鼓、梆子、锣、电子鼓组），没有采样。

## 校验

[onetake](https://github.com/feitangyuan/onetake) 的 `verify_promo.py` 对成片逐段检查（节奏、静止、爆发、音频）：02–07 全部 PASS（音频峰值 ≤ −3 dBFS，静音占比 ≥ 15 %）。
01《一气呵成》已定稿，不再改动，其 `rest` / `audio` 两项不达标（峰值 −2.0 dBFS，静音 2 %）；合成成片时每段统一过 loudnorm（−16 LUFS，−3.5 dBTP）。

## 字体

Noto Sans SC、Noto Serif SC、Space Grotesk（fontsource 变体字体，按需切分子集）、Cormorant Garamond、JetBrains Mono —— 均为 SIL OFL 1.1，许可证见 `fonts/` 与 `../fonts/`。

## 开发记录

由 Claude（Claude Code）编写渲染、配乐与数据提取脚本。画面落款为 境 JING。
