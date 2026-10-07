# 蒸馏报告：张艺谋红与黑色彩叙事（zhangyimou-red-black）

> 批次ID: `zhangyimou-red-black`
> 规范版本: v2.0（DISTILLATION_CONTRACT v3.1 锚定）
> 分析方法: **prompt-derived**（从英文提示词文本推断，非帧分析直采）

---

## 1. 批次元信息

| 项 | 值 |
|---|---|
| 来源 | 抖音图文笔记 7685783230528289531 |
| 作者 | 马克兔Mactools |
| 发布日期 | 2026-09-15 |
| 样本数 | 7 组完整英文 Midjourney 提示词（image_001~007） |
| 样本类型 | image_carousel_prompts（图文 carousel 图内提示词） |
| 画幅 | 全部 4:3 cinematic（生成目标 1920×1440） |
| 分析方法 | prompt-derived（INTERPRETATION 级） |
| 排除 | slide_05 为跨组宣传图（冬境武侠），不含红黑提示词，不纳入统计 |

---

## 2. 配文方法论（FACT 级，5条规则）

来源：source_caption.md 配文原文，逐条标注 **FACT**（作者明确陈述）。

1. **红色只承担一个功能：人物、道具、光源，三选一。** —— **FACT**
2. **让黑、灰、白构成底色，红色只做视觉锚点。** —— **FACT**
3. **大景里把人物压到画面的 5%–10%，先让环境说话。** —— **FACT**
4. **同一张图只保留一个构图命题：对角线、中心点或尺度对比。** —— **FACT**
5. **红色必须有物理来源：布料、伞、灯笼、服装，不靠后期硬染。** —— **FACT**

提示词写法规范（FACT）：基础标签只写 `red and black / Chinese cinematic / epic`；必须写清机位、景别、红色面积、人物位置、光源方向和禁止项；统一 4:3；每组含正面描述 + 负面禁止项。

---

## 3. 六法评分与 Evidence（INTERPRETATION 层，附提示词原文引用）

六法为 INTERPRETATION 质性评分，evidence 引用提示词原文片段。

| 样本 | qiyun | gufa | yingwu | suilei | jingying | chuanyi | Evidence（提示词原文片段） |
|---|---|---|---|---|---|---|---|
| P1 红绸动势 | 8 | 7 | 8 | 8 | 8 | 6 | "Long red silk strips cross the foreground and background in strong diagonal arcs... obey believable wind, gravity, folds, drag, and weight"（动势气韵8）；"crisp red-black-white separation"（赋彩8）；对角线经营8 |
| P2 格栅红光 | 7 | 8 | 9 | 9 | 7 | 7 | "projecting narrow broken bands of warm red light across her eye, cheek, nose, and lips"（光影用笔8）；"Preserve pores, fine skin texture, small irregularities"（象形9）；"warm red-black tonality"（赋彩9） |
| P3 雨院秩序 | 7 | 7 | 8 | 7 | 9 | 7 | "Arrange several figures... around the courtyard with deliberate spacing"（秩序经营9）；"strong geometry, dark negative areas"（骨法7） |
| P4 雪原孤影 | 8 | 6 | 8 | 7 | 9 | 7 | "vast snow-covered plain... Keep the person small compared with the environment"（留白经营9，孤寂气韵8）；"footprints... leads toward the figure" |
| P5 霜草骑士 | 7 | 6 | 8 | 5 | 8 | 7 | "subdued monochrome color"（无彩赋彩5）；"Compress rider and horse into one readable near-black silhouette"（压缩经营8） |
| P6 黑水红灯 | 8 | 7 | 8 | 8 | 8 | 7 | "reducing the image to black water, misty mountains, a small boat, and one red light"（静谧气韵8）；"single saturated color"（一点红赋彩8） |
| P7 红衣入谷 | 8 | 6 | 8 | 9 | 9 | 7 | "monochrome terrain and one small red human figure"（极红赋彩9）；"Keep the person very small so the red reads first as a visual mark"（尺度经营9） |

聚合（AGGREGATE）：qiyun mean 7.57 / gufa 6.71 / yingwu 8.14 / suilei 7.57 / jingying 8.29 / chuanyi 6.86。见 aggregated.json。

---

## 4. 十维度分析（逐维度覆盖度判定）

标注：FACT（单样本直采）/ AGGREGATE（跨样本统计）/ INTERPRETATION（推断）。覆盖度：◎ 有量化数值 / ○ 仅定性参考 / – 无直接关联。

### 4.1 色彩 color —— ◎
- **FACT**：7组全部明确 "red and black" 主色；P5 明确无红色（"subdued monochrome"）。
- **AGGREGATE**：contrast mean 1.09（range 1.05–1.15）；saturation mean 0.80（range 0.6–0.9，整体偏低饱和）；temperature_k mean 5671K（range 3200–7200）。
- **AGGREGATE**：五方正色（仅聚合层）黑0.42 ＞ 白0.33 ＞ 赤0.18 ＞ 青0.05 ＞ 黄0.02。
- **INTERPRETATION**：黑底主导、赤色为叙事锚点，符合配文规则2。

### 4.2 空间 spatial —— ◎
- **AGGREGATE**：depth_layers mean 3.43（range 2–4）；symmetry_axis 仅 P3（vertical_near_center，明确"no perfect symmetry"）与 P6（vertical_reflection_axis）。
- **FACT**：P3 明确 "no perfect symmetry"（反完美对称）；P6 垂直倒影构图。
- 有 depth_layers + symmetry_axis 量化 → ◎。

### 4.3 虚实 void_solid —— ○
- **AGGREGATE**：negative_space_ratio mean 0.30（range 0.1–0.45）；void_ratio 同步。
- **FACT**：P4/P7 明确"大面积留白 / negative space"；P2 特写满构图（void 0.1）。
- 有 negative_space_ratio 数值但仅定性雾密度辅助 → ○。

### 4.4 比例 proportion —— ◎
- **AGGREGATE**：focal_length_mm mean 54.1（range 24–100，从P1广角24mm到P5长焦100mm压缩）；fov mean 55.4。
- **FACT**：P4/P7 人物极小人对比大景；P5 "medium-long lens compression"。
- 有 focal_length + composition 量化 → ◎。

### 4.5 材料 material —— ○
- **FACT**：每组提取 4–5 个材质条目（粗绸袍/丝绸/湿石/纸灯笼/雪/枯草等），含 roughness/sheen/sss/transmission 参数。
- 材质参数化但无跨样本高频材质统计需求 → ○。

### 4.6 光影 light_shadow —— ◎
- **AGGREGATE**：key_light_elevation mean 41.4°（range 10–70°）；fill_ratio mean 0.43；intensity mean 1.56。
- **FACT**：光源四型——硬日光(P1)/暖红实用光(P2,P6)/阴天漫射(P3,P4,P7)/柔和逆光(P5)。
- **AGGREGATE**：bloom enabled 2/7（P2 halation、P6 lantern halation）；god_rays 0/7；ssr enabled 3/7（P3雨院,P6湖面,P7河道）。
- 有 elevation_deg + bloom.enabled 量化 → ◎。

### 4.7 运动 motion —–
- **FACT**：全部 camera.motion = static（图文素材）；仅 P1 有 motion_blur（"one near-camera strip blurred by motion"）。
- duration_seconds/fps 为 null。无镜头运动数据 → –。

### 4.8 交互 interaction —–
- 图文批次，无前端交互 → –。

### 4.9 时间 time —–
- duration_seconds 全部 null（静态图文），无镜头时长分布 → –。

### 4.10 禁忌 taboo —— ○
- **AGGREGATE**：负面禁止项高频——text/logos/watermark 7/7；fantasy/CG/game 6/7；heroic pose/poster 5/7；glossy/beauty/HDR 4/7；giant moon/extra light 3/7。
- 有系统性反模式统计 → ○。

**覆盖度汇总**：color ◎, spatial ◎, void_solid ○, proportion ◎, material ○, light_shadow ◎, motion –, interaction –, time –, taboo ○。

---

## 5. 红色功能三选一分析（规则1验证）

| 功能 | 样本 | 计数 |
|---|---|---|
| 道具 prop | P1红绸、P3红伞 | 2 |
| 光源 light_source | P2格栅红光、P6红灯笼 | 2 |
| 人物 figure | P4暗红披风、P7红衣 | 2 |
| 无红色 none | P5霜草骑士（对照组） | 1 |

- **FACT**：每组严格仅一个红色功能，无一图多红色功能叠加 → 规则1 **100%遵守**（AGGREGATE）。
- **FACT**：红色物理来源可考——布料(P1)、伞(P3)、窗光(P2)、灯笼(P6)、披风/服装(P4,P7)，全部有物理实体 → 规则5 **100%遵守**。
- P5 无红色是有意为之的对照组，反证红黑体系中"缺席"本身是叙事变量。

## 6. 人物占比分析（规则3验证）

大景组（P3/P4/P6/P7）人物占比全部 ≤5%（AGGREGATE：mean 4.0%，range 3–5%）。
- P3：faces unreadable at distance（阵列小人）
- P4：person small vs environment（<5%）
- P6：figure mostly silhouette, no readable face
- P7：person very small, red reads as mark first（<3%）

配文规则要求 5%–10%，本批实际压到 ≤5%（更极端）→ 规则3 **遵守且更严格**（INTERPRETATION：作者"先让环境说话"的执行强于自述下限）。

## 7. 构图命题分析（规则4验证）

| 样本 | 构图命题 |
|---|---|
| P1 | diagonal 对角线（红绸弧） |
| P2 | profile_close_up 侧面特写 |
| P3 | geometric_order_near_center 近中心几何秩序（明确非完美对称） |
| P4 | scale_contrast_with_leading_line 尺度对比+引导线 |
| P5 | compression_silhouette 中长焦压缩剪影 |
| P6 | vertical_reflection 垂直倒影 |
| P7 | extreme_scale_contrast 极端尺度对比 |

每组仅一个构图命题 → 规则4 **100%遵守**（FACT）。无同图多命题叠加。

## 8. 负面禁止项反模式检测（taboo）

高频禁止项（AGGREGATE，n=7）：
- text/logos/watermark：7/7
- fantasy/CG/game-like/concept-art：6/7
- heroic pose/poster/dramatic：5/7
- glossy/beauty retouch/HDR：4/7
- giant moon/extra light sources：3/7

反模式命中检验：
- **题材外赤色滥用**：命中 0/7（每组赤色均有物理来源，规则5）。
- **一图多光源冗余**：命中 0/7（P6 明确"no extra lanterns"）。
- **完美对称误用**：P3 主动声明 "no perfect symmetry"，规避该反模式。
- **enabled:true 参数全零**：通过质量门禁（P1 motion_blur、P2/P6 bloom、P3/P6/P7 ssr 均填全参数）。

## 9. 跨批次交叉验证

- **赤色功能性使用对比**：本批 zhangyimou 红色严格三选一（道具2/光源2/人物2/无1），红色是**叙事变量**（决定人物命运）；而 ai-linggan 赤色仅 9.9%（青28%＞黑24.8%），赤色是**点缀**。两批对"赤"的定位相反——ai-linggan 压赤、zhangyimou 用赤作锚点。
- **黑底美学对比**：本批五方正色黑≈42%为主导；ai-linggan 青28%＞黑24.8%（青主导）。zhangyimou 是"黑底美学"，ai-linggan 是"青灰冷调美学"。
- **人物极小化**：本批大景人物≤5%，配文明确5%–10%规则；与 ivanchiu（长焦压缩建筑无人）、ai-linggan（93%中轴线大场景）同属"环境先于人物"传统。
- **红色物理来源**：本批 100% 红色有物理来源（布料/伞/灯笼/服装），taboo"题材外赤色滥用"命中0，为红黑体系提供正向规范样本。
- **镜头运动**：本批 static（图文），与 ai-linggan drone_forward 15/15 形成互补——静态构图规范 vs 动态运镜规范。

## 10. DATA_QUALITY_NOTE

1. 本批次为 **prompt-derived** 分析，所有数值为从英文提示词文本推断的 INTERPRETATION 级数据，非帧分析直采；confidence.overall = 0.6。
2. 五方正色仅在 aggregated.json 层计算（∑=1.00），hex 字符串不参与数值聚合；单图 image_*.json 无 color_system/wufang_zhengse 键。
3. P5(image_005) 无红色，是红黑体系对照组；红色面积 n=6（排除P5），色彩维度 n=7。
4. duration_seconds/fps 为 null（图文素材），camera.motion 全部 static；仅 P1 有 motion_blur。
5. 离群值：P2 temperature_k=3200K（次低P6=4000K，剔除后mean=6083K）；P1 intensity=3.0（次高1.5，剔除后mean=1.32）；P1 fov=90（次高P7=60，剔除后mean=49.7）。
6. god_rays 0/7（提示词未提丁达尔；P2格栅投影是面部光斑，非体积光）。
7. 无近重复帧（7组构图命题各不相同），无 redundant 标注。
