# 素材库蒸馏维度契约（Authoritative Contract）

> **版本**: v3.1
> **锚定**: `DISTILLATION_SPEC_v2.0.md` 第十一节「蒸馏输出契约」JSON Schema（唯一权威字段源）+ `modules/evidence-index.md` 关联矩阵
> **原则**: 不新造维度、不新造顶层键、不制造第二事实源——蒸馏产物字段名必须与 v2.0 输出契约逐字一致
> **生效**: 本契约生效后所有新批次必须遵守；历史批次按本契约做数据质量标注，不改上游样本

---

## 0. 蒸馏单元与产物契约（先锁死，再谈维度）

- **单元**: 1 个来源批次 → 1 个 `distillation/<batch-id>/` 目录。
- **每条素材**产出 `video_NNN.json`，字段**严格遵循 v2.0 第十一节 JSON Schema**，禁止新增顶层键、禁止改字段名、禁止缺基础元数据。
- **批次聚合**产出 `aggregated.json` + `DISTILLATION_REPORT.md`。
- **三层标注强制**: 每个结论必须标 `FACT`（单样本直采）/ `AGGREGATE`（跨样本统计）/ `INTERPRETATION`（推断，可被后续批次推翻）。

### 0.1 v2.0 必采顶层键（18个，缺一即不合格）

```
video_id, video_title, duration_seconds, resolution{width,height}, fps,
rendering, lighting, shadows, volumetric, postprocessing,
materials, water, particles, camera, chinese_aesthetic,
library_mapping, keyframes_analyzed, confidence
```

### 0.2 历史批次偏差标注（DATA_QUALITY_NOTE，不改上游）

| 批次 | 偏差类型 | 说明 |
|---|---|---|
| ai-linggan | 无单视频JSON | 仅输出维度聚合JSON（color-system等），无 video_NNN.json |
| yanjian | 字段名大量改名 | rendering→rendering_pipeline, lighting→light_shadow, shadows→嵌套进light_shadow, volumetric→volumetric_effects, materials→material, camera→camera_composition, chinese_aesthetic→chinese_aesthetic_six_laws, library_mapping→effect_to_library_mapping |
| yanjian | 缺基础元数据 | 缺 duration_seconds, resolution, fps, confidence |
| yanjian | 新增顶层键 | color_system, motion, midjourney_prompt, blogger, keyframe_scene_map, particles_note（v2.0 无这些键） |
| yanjian | 六法键名不一致 | v2.0 用缩写 qiyun/gufa/yingwu/suilei/jingying/chuanyi，yanjian 用全称 qiyun_shengdong 等 |

---

## 第一层：10 个可测物理维度（对应 evidence-index 矩阵）

每个维度 = `模块` ← `必采 JSON 字段`（v2.0 真实键名）→ `量化指标` → `覆盖度判定`。

| # | 维度 / 模块 | 必采字段（v2.0 real keys） | 量化指标（FACT） | ◎ 判定线 |
|---|---|---|---|---|
| 1 | **色彩 `color.md`** | `rendering.color_grading{contrast,saturation,temperature_k}`、`rendering.tone_mapping`、`rendering.exposure_ev`、`materials[].base_color`、`water.color_shallow/color_deep`、`lighting.key_light.color` | 主/辅/点缀色 hex（从 materials/water/lighting 提取）、色温、饱和度、对比度、色调映射曲线 | 有 saturation+contrast+temperature_k 数值 |
| 2 | **空间 `spatial.md`** | `camera.composition{type,horizon_position,depth_layers,symmetry_axis}`、`camera.projection/fov_deg/aspect_ratio` | 中轴线命中（是/否）、景深层数、对称度、地平线位置 | 有 depth_layers+symmetry_axis |
| 3 | **虚实 `void_solid.md`** | `camera.composition.negative_space_ratio`、`chinese_aesthetic.void_ratio`、`chinese_aesthetic.solid_void_ratio`、`volumetric.fog.density`、`particles[]` | 留白比例、实虚比、雾密度、粒子密度 | 有 negative_space_ratio 数值 |
| 4 | **比例 `proportion.md`** | `camera.fov_deg`/`camera.focal_length_mm`、`camera.composition.horizon_position`、`camera.composition.depth_layers` | 焦段（长焦压缩度）、三分位主体位、层间比例 | 有 focal_length_mm+composition |
| 5 | **材料 `material.md`** | `materials[]{name,brdf,base_color,metallic,roughness,clearcoat,sheen,sss,transmission,ior}`、`water{...}` | 高频材质类型、roughness/metallic 分布、SSS/透射占比 | 有 ≥3 材质参数化条目 |
| 6 | **光影 `light_shadow.md`** | `lighting.key_light{elevation_deg,azimuth_deg,intensity,color_temp_k,color}`、`lighting.fill_ratio`、`shadows{type,radius}`、`volumetric{god_rays,fog}`、`postprocessing{bloom,ao,ssr}` | 光源仰角、补光比、体积光启用率、God Rays率、软阴影率、Bloom强度 | 有 key_light.elevation_deg + bloom.enabled |
| 7 | **运动 `motion.md`** | `camera.motion{type,speed,easing,shake_amplitude}`、`duration_seconds`、`postprocessing.motion_blur{enabled,shutter_angle_deg,intensity}` | 镜头类型、镜头时长、easing、抖动幅度、运动模糊 | 有 camera.motion.type + easing |
| 8 | **交互 `interaction.md`** | 仅前端/交互类批次：需在该批 schema 内扩展（v2.0 无此字段，前端批可在 chinese_aesthetic 或新增批次级 JSON 中记录，但单视频 video_*.json 不新增键） | 交互类型计数、惯性 damping、可访问性降级率 | 有 ≥1 批交互量化 |
| 9 | **时间 `time.md`** | `duration_seconds`、`camera.motion.type`、镜头时长分布 | 平均镜头时长、节奏（慢/快） | （当前仅弱证据，一般 ○） |
| 10 | **禁忌 `taboo.md`** | 反模式检测（跨字段）：可访问性缺失、题材外赤色滥用、对称破坏、材质物理冲突、enabled:true 但参数全零 | anti-pattern 命中项 + 计数 | 有系统性反模式统计 |

**覆盖度标记（写回矩阵）**：`◎` 有量化数值 / `○` 仅定性参考 / `–` 无直接关联。不得为填表虚构数据——无数据就是 `–`。

### 1.1 五方正色（wufang_zhengse）的定位

v2.0 单视频 JSON **没有** `wufang_zhengse_distribution` 字段。五方正色是**批次聚合层**概念：
- 从单视频的 `materials[].base_color`、`water.color_shallow/deep`、`lighting.key_light.color` 提取主色 hex
- 在 `aggregated.json` 中映射到青/赤/黄/黑/白五方，输出数值占比（∑≈1.00）
- **禁止**在单视频 video_*.json 中新增 `color_system` 或 `wufang_zhengse_distribution` 顶层键

---

## 第二层：谢赫六法质性评分（holistic，v2.0 schema 内）

`chinese_aesthetic.six_laws.<law>`，六法必须全采，键名严格用 v2.0 缩写：

| v2.0 键名 | 全称 | 取值 |
|---|---|---|
| `qiyun` | 气韵生动 | 0–10 |
| `gufa` | 骨法用笔 | 0–10 |
| `yingwu` | 应物象形 | 0–10 |
| `suilei` | 随类赋彩 | 0–10 |
| `jingying` | 经营位置 | 0–10 |
| `chuanyi` | 传移模写 | 0–10 |

- v2.0 中六法是纯数值（`"qiyun": 0`），evidence 需写在 `DISTILLATION_REPORT.md` 或 `aggregated.json` 的 per-video breakdown 中，不在单视频 JSON 内嵌套 evidence 字段。
- 分数是 `INTERPRETATION` 层，**必须**在报告中附 evidence 引用具体 frame。无证据的分数作废。
- `chinese_aesthetic` 还必须采 `void_ratio`、`solid_void_ratio`、`ink_levels`、`ink_contrast`。

---

## 第三层：聚合与数据质量硬规则（违反即判废）

1. **逐字段独立 n**：色彩的 n 可以 ≠ 空间的 n。`aggregated.json` 每个聚合值旁必须带 `n`。
2. **五方正色必须是数值且 ∑≈1.00**（仅在 aggregated.json 层）。若某素材主色 hex 无法明确映射到五方，**排除出数值聚合**并写进 `DATA_QUALITY_NOTE`——**不改上游、不静默丢弃**。
3. **聚合值四件套**：任何 AGGREGATE 报 `mean + median + range + n`。
4. **离群值显式处理**：单样本 ≥1.5× 次高值时，额外报"剔除离群后的 mean"，并点名该样本。
5. **双峰不取均值**：当分布按题材分裂，**按题材分流**，不得用会同时偏离两端的聚合均值冒充推荐值。
6. **关键帧冗余标注**：近重复帧标 `redundant`，不重复计数。
7. **跨批次结论**需 ≥2 批独立同向才可升为稳定结论。
8. **v2.0 质量门禁七条**（来自规范第十二节，必须逐条过）：
   - 参数完整性：所有 `enabled: true` 的效果必须填写全部关联参数
   - 数值精度：所有数值必须是具体数字，禁止"高/中/低"
   - 颜色格式：所有颜色必须是 `#RRGGBB` 十六进制
   - 可执行性：`library_mapping` 中的参数必须能直接复制到对应库构造函数
   - 置信度标注：每个推断参数必须标注 `confidence`（0.0–1.0），低于0.5标 `estimated: true`
   - 关键帧证据：每个结论必须关联至少1个关键帧编号
   - 无幻觉：视频中不存在的效果必须明确写 `enabled: false`

---

## 禁止（scope guard）

- 不新增顶层 JSON 键、不改 v2.0 字段名、不缺 v2.0 必采字段。
- 不修改上游 video JSON / `aggregated.json` 已有样本。
- 不把蒸馏结论直接写进 design-compiler 的 `grammar-rules.json` / schema——那是独立授权项。
- 蒸馏完一批：只更新本批 `distillation/` + `evidence-index.md`（矩阵行 + 跨批次结论），不动 roadmap、不碰其它 OPEN 项。
- 五方正色只在 `aggregated.json` 层计算，**禁止**写入单视频 video_*.json。

---

## 变更记录

| 版本 | 日期 | 变更 |
|---|---|---|
| v3.0 | 2026-10-06 | 初版。锚定 evidence-index 矩阵 + yanjian 实际字段（后证实 yanjian 字段名不符合 v2.0） |
| v3.1 | 2026-10-06 | **修正**：全部字段名锚定到 v2.0 第十一节 JSON Schema（唯一权威源）。新增 0.1 必采顶层键清单、0.2 历史批次偏差标注。明确五方正色仅在 aggregated.json 层计算，禁止写入单视频JSON。六法键名严格用 v2.0 缩写。新增 v2.0 质量门禁七条作为硬规则第8条。 |
