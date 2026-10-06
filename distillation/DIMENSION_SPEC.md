# 素材库蒸馏维度规范（Distillation Dimension Spec）

> 本文件规定素材库蒸馏的**维度、必采字段、量化指标与数据质量规则**。
> 所有维度锚定到现有 `distillation/<batch>/video_*.json` schema 字段，不新造顶层维度、
> 不制造第二事实源，使蒸馏产物能直接喂进 `modules/evidence-index.md` 关联矩阵与下游模块。

## 0. 蒸馏单元与产物契约

- **单元**：1 个来源批次 → 1 个 `distillation/<batch-id>/` 目录。
- **每条素材**产出 `video_NNN.json`（视频）或等价 `image_NNN.json`（图），字段沿用现有
  schema，**禁止新增顶层键、禁止改变现有字段语义**。
- **批次聚合**产出 `aggregated.json` + `DISTILLATION_REPORT.md`。
- **三层标注强制**：每个结论必须标注
  - `FACT` —— 单样本直采值（取自某条 video JSON）；
  - `AGGREGATE` —— 跨样本统计值（mean/median/range/n）；
  - `INTERPRETATION` —— 基于事实的推断，可被后续批次推翻。

## 第一层：10 个可测物理维度（对应 evidence-index 矩阵）

每个维度 = `模块` ← `必采字段（真实键名）` → `量化指标` → `覆盖度判定`。

| # | 维度 / 模块 | 必采字段（real keys） | 量化指标（FACT） | ◎ 判定线 |
|---|---|---|---|---|
| 1 | 色彩 `color.md` | `color_system.wufang_zhengse_distribution{qing,chi,huang,hei,bai}`、`primary/secondary/accent_hex`、`saturation`、`contrast`、`color_temperature_k` | 五方正色占比（数值，∑=1.00）、主/辅/点缀色 hex、色温 | 有数值五色分布 |
| 2 | 空间 `spatial.md` | `camera_composition.composition{type,horizon_position,depth_layers,symmetry_axis}`、`projection/fov_deg/aspect_ratio` | 中轴线命中（是/否）、景深层数、对称度、地平线位置 | 有景深层数 + 对称轴 |
| 3 | 虚实 `void_solid.md` | `camera_composition.composition.negative_space_ratio`、`volumetric_effects.fog.density`、`particles[]` | 留白比例、雾密度、粒子密度 | 有 negative_space_ratio 数值 |
| 4 | 比例 `proportion.md` | `camera_composition.fov_deg/focal_length_mm`、`composition.horizon_position`、主体竖向位、`depth_layers` 相对比 | 焦段（长焦压缩度）、三分位主体位、层间比例 | 有焦段 + 构图比例 |
| 5 | 材料 `material.md` | `material[]{brdf,roughness,metallic,clearcoat,sheen,sss,transmission,ior,base_color_hex}`、`water{...}` | 高频材质类型、roughness/metallic 分布、SSS/透射占比 | 有 ≥3 材质参数化条目 |
| 6 | 光影 `light_shadow.md` | `light_shadow{key_light.elevation_deg/azimuth_deg/intensity/color_temp_k, fill_ratio, shadows{type,radius}}`、`volumetric_effects{god_rays,fog}`、`postprocessing{bloom,ao,ssr}` | 光源仰角、体积光启用率、God Rays 率、软阴影率、Bloom 强度 | 有体积光/辉光启用数据 |
| 7 | 运动 `motion.md` | `motion{camera_motion_type,duration_estimate_seconds,transition_type,easing}`、`camera_composition.motion{type,speed,shake_amplitude}` | 镜头类型、镜头时长、转场、easing；（前端批：duration/easing/stagger） | 有时长 + easing 量化 |
| 8 | 交互 `interaction.md` | 仅前端/交互类批次：`autoplay/drag/scroll/hover/reduced-motion`（需在该批 schema 内声明） | 交互类型计数、惯性 damping、可访问性降级率 | 有 ≥1 批交互量化 |
| 9 | 时间 `time.md` | `motion.duration_estimate_seconds`、`transition_type`、镜头时长分布 | 平均镜头时长、节奏（慢/快） | 当前多为弱证据，一般记 ○ |
| 10 | 禁忌 `taboo.md` | 反模式检测（跨字段）：可访问性缺失、题材外赤色滥用、对称破坏、材质物理冲突 | anti-pattern 命中项 + 计数 | 有系统性反模式统计 |

**覆盖度标记（写回矩阵）**：`◎` 有量化数值 / `○` 仅定性参考 / `–` 无直接关联。
不得为填表虚构数据 —— 无数据即 `–`。

## 第二层：谢赫六法质性评分（holistic，已在 schema 内）

`chinese_aesthetic_six_laws.<law>{score: 1-10, evidence: "…"}`，六法必须全采：

- `qiyun_shengdong`（气韵生动）
- `gufa_yongbi`（骨法用笔）
- `yingwu_xiangxing`（应物象形）
- `suilei_fucai`（随类赋彩）
- `jingying_weizhi`（经营位置）
- `chuanyi_moxie`（传移模写）

`score` 属 `INTERPRETATION` 层，**必须**附 `evidence` 引用具体 frame。无证据的分数作废。

## 第三层：聚合与数据质量硬规则

1. **逐字段独立 n**：色彩的 n 可以 ≠ 空间的 n。`aggregated.json` 每个聚合值旁必须带 `n`。
2. **五方正色必须是数值且 ∑≈1.00**。若某素材该字段存的是 hex 字符串（如 yanjian 的
   `video_003`/`video_005`），**排除出数值聚合**并写进 `DATA_QUALITY_NOTE` —— 不改上游、
   不静默丢弃。
3. **聚合值四件套**：任何 `AGGREGATE` 报 `mean + median + range + n`。
4. **离群值显式处理**：单样本 ≥1.5× 次高值时，额外报“剔除离群后的 mean”，并点名该样本
   （如 yanjian `chi` 被 `video_006` 桃花源抬高）。
5. **双峰不取均值**：当分布按题材分裂（如留白 0.5 vs 0.26），按题材分流，不得用会同时偏离
   两端的聚合均值冒充推荐值。
6. **关键帧冗余标注**：近重复帧（如 frame_05/06）标 `redundant`，不重复计数。
7. **跨批次结论**需 ≥2 批独立同向才可升为稳定结论（如“青为主调”）。

## 禁止（scope guard）

- 不新增顶层 JSON 键、不改现有字段语义。
- 不修改上游 video JSON / `aggregated.json` 已有样本。
- 不把蒸馏结论直接写进 design-compiler 的 `grammar-rules.json` / schema —— 那是独立授权项。
- 蒸馏完一批：只更新本批 `distillation/` + `evidence-index.md`（矩阵行 + 跨批次结论），
  不动 roadmap、不碰其它 OPEN 项。

## 执行流程

1. 逐素材按第一层 + 第二层采全字段 → `video_NNN.json`。
2. 按第三层规则聚合 → `aggregated.json`（每值带 n，四件套，离群/双峰显式处理）。
3. 写 `DISTILLATION_REPORT.md`，结论按 FACT / AGGREGATE / INTERPRETATION 分层。
4. 更新 `modules/evidence-index.md`：矩阵行（◎/○/–）+ 跨批次对照结论。
