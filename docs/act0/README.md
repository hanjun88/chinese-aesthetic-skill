# ACT0 美术方向与镜头规格

目标：把 ACT0（「满屏云海中一扇门」）从当前的暗色卡片页，定义成可直接交给实现线程的电影级 3D 场景。本目录只含规格，不含实现代码。

## 现状（VERIFIED）

- `src/components/Act0Showcase.tsx` 是展示 FSM 与参数表的 React 页面；`package.json` 没有 three / gsap 依赖，`src` 内无 canvas / WebGL（grep 无命中）。
- 截图证据：`/mnt/project-files/verify/cas-main-latest/desktop-1440-act0-full.png`，为暗色卡片 + 文字参数，无云海、无门、无材质。
- `assets/ACT0/` 只有 4 份 md；`master-plate.md` 要求的 `depth.png`、`mask_door/cloud/ground.png` 与 `material-params.md` 要求的各贴图**均不存在**（ls 核对）。

## 文档

| 文件 | 内容 |
|---|---|
| [01-reference-analysis.md](01-reference-analysis.md) | 27 张参考图的构图、光位、色温、材质、尺度提炼，含实测色值 |
| [02-art-direction.md](02-art-direction.md) | 一页纸艺术方向：色板、光照、雾的层次、材质清单 |
| [03-shot-list.md](03-shot-list.md) | 按 FSM 状态逐个写镜头；Camera Dive / Dolly Zoom 的参数算法 |
| [04-interaction-spec.md](04-interaction-spec.md) | 输入到响应映射：阈值、缓动、边界、触屏降级 |
| [05-tech-budget.md](05-tech-budget.md) | 帧率、draw call、面数、纹理预算与降级 |
| [06-acceptance.md](06-acceptance.md) | 每状态的截图检查点、量化判据、AI 模板反例 |
| [palette.svg](palette.svg) | 色板色卡（原创，非第三方素材） |

## 结论标签

VERIFIED = 已对文件/数据核对；FAIL = 已核对且不符合；BLOCKED = 缺素材/前提无法判定；NOT_TESTED = 属于规格，尚未实现或运行。本目录所有「实现后应达到」的判据一律为 NOT_TESTED。

## 与既有资产的冲突（VERIFIED，实现时以本目录为准，需另开 PR 同步旧文件）

| 旧文件 | 旧说法 | 冲突 | 本规格的处理 |
|---|---|---|---|
| `master-plate.md` 色彩方案 | 天空 `#87CEEB ~ #B0E0E6` | 参考图实测天空是低饱和灰蓝 `#758E9E`–`#9EA5A9`；`#87CEEB` 是通用「天空蓝」，属模板色 | 02 的色板 |
| `material-params.md` 云雾 | `PointsMaterial` 白粒子 + 加色混合金粉 | 用户明确禁止廉价粒子；加色金粉易成泛滥辉光 | 云海用分层体积/射线步进，金尘用有限数量的实体小片（见 02 §4） |
| `interaction-timeline.md` §3 / `fsm.md` 转换表 | 静止 + click(门) 直接进入新境界 | `fsm.md` 状态图要求先经「心门打开」，两处自相矛盾 | 以状态图为准：仅 `心门打开` 可 click 进入；静止时点门触发「门轻震 + 提示下潜」（04 §4） |
| `fsm.md` | 7 个状态（含终态） | 任务口径写 6 个 | 按 6 个交互态 + 1 个终态「进入新境界」处理 |
| `master-plate.md` 禁忌 | 「无亮金」 | 参考图金色约占画面 0.04%–2.4%，色相 `#C2A275`–`#DAB08C`（desaturated） | 沿用「哑金、面积 ≤2%」 |

## 缺的参考（BLOCKED，不凭空补）

- 真实摄影：木门（板门/乌木）、青石板与苔藓、晨雾云海延时。27 张参考里**没有一张是真实摄影**：11 张为 Midjourney 生成图，16 张为他人 AI 视频关键帧。材质的物理可信度只能靠 PBR 参数 + 后续补采真实贴图，现有素材无法证明。
- 歇山顶门楼的正面近景参考：无。
- 云海运动参考视频：蒸馏 json 里有视频分析，但仓库内没有视频原片。
- 参考图的版权：仅限内部研究（见 `distillation/*/SOURCE_NOTICE.md`），**本目录不复制、不再分发任何第三方图片**，只写文件名与测得数值。

## 要点

1. 当前 ACT0 无任何 3D 内容（VERIFIED），差距是「从零做场景」，不是调样式。
2. 艺术方向：宋式温润的晨曦云海，冷灰蓝阴影 + 暖奶白高光，金色仅作 ≤2% 点缀。
3. 云海用体积/分层射线步进表现，不用粒子；材质全 PBR，roughness 下限见 02。
4. Camera Dive 用于「下潜旋流」，Dolly Zoom 只用于「心门打开」，参数公式见 03。
5. 目标 60fps 桌面 / 30fps 移动，无 WebGL 回退到分层视差静帧，见 05。
