# 蒸馏报告：神兽主题图文（四圣兽 + 鎏金山海经）（shenshou-shanhaijing）

> 批次ID: `shenshou-shanhaijing`
> 规范版本: v2.0（与 batch_01 zhangyimou-red-black 同构，18顶层键）
> 分析方法: **prompt-derived**（从双语提示词文本推断，非帧分析直采）

---

## 1. 批次元信息

| 项 | 值 |
|---|---|
| 来源A | 抖音图文笔记 7684127920587734196（星辰鲸起·第五集 四圣兽） |
| 来源B | 抖音图文笔记 7675998811990347008（X-Pem·中式美学第六期 鎏金山海经） |
| 发布日期 | 2026-09-11（A）/ 2026-08-20（B） |
| 样本数 | 13 组提示词（image_001~013） |
| 样本构成 | note02 核心4条圣兽 + note02补充山海经九尾狐1条 + note03 鎏金山海经8条 |
| 样本类型 | image_carousel_prompts（图文 carousel 图内提示词） |
| 画幅 | 5× 16:9（1920×1080，note02）+ 8× 3:4（1080×1440，note03） |
| 分析方法 | prompt-derived（INTERPRETATION 级，confidence 0.60~0.62） |
| 排除 | note02 slide_10貂蝉 / slide_11关羽 / slide_12未来海港城（偏离神兽主题，详见§11） |

---

## 2. 配文方法论（FACT 级）

来源：两条笔记配文原文，逐条标注 **FACT**（作者明确陈述）。

**note02 星辰鲸起（四圣兽）**
1. 大模型用 **Midjourney-v8.2**，提示词采用**中文长段**写法。 —— **FACT**
2. 出图为**包含场景的原画**（非纯角色设定图），统一 `--ar 16:9 --hd`。 —— **FACT**
3. `--stylize` 在 200~350 间浮动（青龙350/白虎200/朱雀350/玄武350）。 —— **FACT**
4. 四圣兽主系列**无显式负面提示词段**，全靠正向描述堆砌 + "超高细节"约束。 —— **FACT**

**note03 X-Pem（鎏金山海经）**
5. 定位为**新风格 skill**：统一鎏金中式美学，统一 `--ar 3:4 --hd --v 8.1`。 —— **FACT**
6. 每条提示词为**双语**（中文正向 + ENGLISH PROMPT），互译对应。 —— **FACT**
7. `--stylize` 420~850、`--chaos` 6~16 浮动；帝江乐舞一条用 `--raw`。 —— **FACT**
8. 每条均追加**神兽专属 `--no` 禁止项**（除通用 text watermark logo 外），并附"画面反推负面提示词"质量校验卡。 —— **FACT**

---

## 3. 六法评分与 Evidence（INTERPRETATION 层，附提示词原文引用）

| 样本 | qiyun | gufa | yingwu | suilei | jingying | chuanyi | Evidence（提示词原文片段） |
|---|---|---|---|---|---|---|---|
| 001 青龙 | 9 | 7 | 8 | 9 | 8 | 7 | "S形盘旋俯冲…金色圣光、体积光…史诗东方神话"（盘旋动势气韵9）；"苍青玉鳞，鳞片带有鎏金描边"（赋彩9）；超广角极端仰视 |
| 002 白虎 | 8 | 7 | 8 | 8 | 8 | 7 | "黄昏金橙色逆光…三字型构图，前中远景平行"（秩序经营8）；"毛发细节丰富…高端数字哑光绘景"（象形8） |
| 003 朱雀 | 9 | 7 | 8 | 9 | 8 | 7 | "高速飞越云海…翅膀与尾羽动态模糊"（飞动感韵9）；"冷蓝阴影与暖金高光对比"（冷暖赋彩9）；丁达尔体积光 |
| 004 玄武 | 8 | 8 | 7 | 8 | 8 | 7 | "超低机位仰视…用建筑尺度反衬玄武的恐怖体量"（巨物骨法8）；"龟壳如黑色山岳…双眼散发金色神光"（赋彩8） |
| 005 九尾狐 | 8 | 7 | 9 | 6 | 8 | 6 | "hyper-realistic fur and skin texture…photorealistic wildlife"（象形9）；"low-saturated dark tones"（无彩赋彩6）；ant-sized human 大小对比 |
| 006 青丘九尾 | 9 | 6 | 8 | 9 | 9 | 7 | "elegant body formed from translucent white jade…liquid gold glowing beneath its fur"（通透赋彩9）；"soft-focus radiance…gentle bloom"（晕感光韵9） |
| 007 双鹤天门 | 9 | 7 | 8 | 9 | 9 | 8 | "vast wings forming an elegant spiral…feathers dissolving into glowing comet dust"（螺旋经营9）；"mineral-pigment textures"（穿融工笔8） |
| 008 夔东海 | 9 | 7 | 8 | 8 | 9 | 7 | "body translucent like dark blue crystal water…golden lightning moving through translucent muscles"（通透象形9）；dramatic vertical silhouette |
| 009 鹿蜀 | 9 | 6 | 8 | 9 | 9 | 7 | "tiger patterns formed from brilliant molten-gold filigree…hoofstep blooming into circular golden waves"（金线赋彩9）；sweeping upward movement |
| 010 烛阴 | 9 | 7 | 8 | 8 | 9 | 7 | "translucent like dark red crystal lacquer and flowing silk…one awakening gaze turning horizon to peach-gold dawn"（昼夜转换气韵9） |
| 011 帝江乐舞 | 9 | 7 | 8 | 8 | 8 | 8 | "concentric rings of golden light across the cloud sea…blue-green shanshui fused with cinematic fantasy"（青绿穿融8）；eclipse halo 框景 |
| 012 文鳐鱼 | 9 | 6 | 8 | 9 | 9 | 7 | "carp-shaped body with vast bird wings…feathers dissolving into golden sparks and gold rain"（鱼鸟赋彩9）；halation |
| 013 帝江混沌 | 9 | 6 | 8 | 8 | 9 | 7 | "body translucent like warm amber crystal…cinnabar core suspended inside…wing membranes traced with gold-leaf veins"（琥珀通透象形9） |

聚合（AGGREGATE，见 aggregated.json）：qiyun mean 8.77 / gufa 6.77 / yingwu 8.00 / suilei 8.31 / jingying 8.54 / chuanyi 7.08。
**解读**：本批 qiyun(8.77) 与 jingying(8.54) 显著高于 gufa(6.77)——鎏金山海经重"气韵生动/经营精微"，轻"骨法用笔"（非线性白描，而是体积光影插画）；与 batch_01 张艺谋（jingying 8.29 / gufa 6.71）的 gufa 低位一致，但 qiyun 更高（神兽神性＞人物叙事）。

---

## 4. 十维度分析（逐维度覆盖度判定）

标注：FACT（单样本直采）/ AGGREGATE（跨样本统计）/ INTERPRETATION（推断）。覆盖度：◎ 有量化数值 / ○ 仅定性参考 / – 无直接关联。

### 4.1 色彩 color —— ◎
- **AGGREGATE**：contrast mean 1.13（range 1.10–1.20）；saturation mean 0.80（median 0.85，range 0.55–0.92）；temperature_k mean 5985K（range 4200–8500）。
- **AGGREGATE**：五方正色（仅聚合层）青0.38 ＞ 黄0.27 ＞ 白0.20 ＞ 黑0.10 ＞ 赤0.05。
- **FACT**：note03 统一夜底"deep blue night / midnight indigo"（青主导）；鎏金"liquid gold / molten amber"为签名强调（黄0.27）。
- **INTERPRETATION**：与 batch_01（黑0.42主导、赤0.18叙事锚点）相反——本批青蓝夜底+金色光晕主导，赤色仅点缀（0.05）。

### 4.2 空间 spatial —— ○
- **AGGREGATE**：depth_layers mean 3.85（range 3–4）；symmetry_axis 出现于 image_003/004/006/011/013（vertical_near_center）。
- **FACT**：巨物尺度反衬为统一母题——每张都有"微小人类/建筑"（灯笼旅人/朝圣者/孩子/乐师/蚂蚁人）仰望神兽。
- 有 depth_layers 量化但空间关系主要靠尺度反衬定性 → ○。

### 4.3 虚实 void_solid —— ○
- **AGGREGATE**：negative_space_ratio mean 0.31（range 0.20–0.40）；void_ratio 同步。
- **FACT**：note03 高频"luminous atmospheric haze / 发光大气薄雾 / 大气纵深"；云海为统一虚体。
- 有 negative_space_ratio 数值但雾密度为定性辅助 → ○。

### 4.4 比例 proportion —— ○
- **AGGREGATE**：focal_length_mm mean 36.2（range 14–50）；fov mean 67.1（range 55–90）。
- **FACT**：note02 用超广角14mm极端仰视（青龙/玄武）强调巨物；note03 统一50mm中焦竖幅纪念碑式构图。
- 有 focal/fov 量化但神兽-人比例靠"tiny/micro"定性 → ○。

### 4.5 材料 material —— ◎
- **FACT**：65个材质条目，全部含10字段参数。神兽材质谱系：鳞片（青龙玉鳞/文鳐金箔鳞/烛阴丝绸鳞）、毛发（白虎/九尾狐粗毛/鹿蜀鬃）、羽毛（朱雀焰羽/双鹤瓷羽/文鳐翼）、半透明玉/水晶躯体（note03全部8张）、鎏金金属脉络。
- **AGGREGATE**：半透明SSS材质（transmission≥0.3）出现于 note03 全部8张；鎏金高金属材质（metallic≥0.9）6/13。
- 材质参数化充分 → ◎。

### 4.6 光影 light_shadow —— ◎
- **AGGREGATE**：key_light_elevation mean 44.6°（range 12–60）；fill_ratio mean 0.32；intensity mean 1.68。
- **AGGREGATE**：bloom enabled 12/13（仅 image_005 raw 关闭）；god_rays enabled 4/13（青龙圣光/朱雀丁达尔/青丘月晕/双鹤月光）。
- **FACT**：note03 统一"巨大月亮/日蚀背光 halo + 体内液态金/朱砂核心自发光"双光源。
- 有 elevation + bloom.enabled 量化 → ◎。

### 4.7 运动 motion —–
- **FACT**：全部 camera.motion = static（图文素材）；duration_seconds/fps = null；仅 image_003 朱雀有 motion_blur（翅膀尾羽）。无镜头运动数据 → –。

### 4.8 交互 interaction —–
- 图文批次，无前端交互 → –。

### 4.9 时间 time —–
- duration_seconds 全部 null（静态图文），无镜头时长分布 → –。（注：烛阴"苏醒凝视转昼夜"为画面内叙事时间，非镜头时长。）

### 4.10 禁忌 taboo —— ○
- **AGGREGATE**：负面高频——text/watermark/logo 8/8；modern_buildings 8/8；解剖畸形/肢体数错 8/8；solid-metal statue 3；face/eyes/mouth 2；wings/extra-legs/rider 各1。
- 有系统性反模式统计 → ○。

**覆盖度汇总**：color ◎, spatial ○, void_solid ○, proportion ○, material ◎, light_shadow ◎, motion –, interaction –, time –, taboo ○。与任务预期一致。

---

## 5. 鎏金风格专项分析（note03 核心美学）

**FACT 级特征**（8张统一）：
1. **半透明兽身**：全部为"translucent white jade / opalescent glass / moonlit porcelain / amber crystal / weightless silk"——神兽不是实心血肉，而是玉/瓷/水晶/丝绸构成的透光体（transmission 0.30–0.45，sss 0.40–0.50）。
2. **液态黄金皮下脉络**：每张都有"liquid gold flowing beneath skin / gold filigree tracing / gold-leaf outlined scales"——金色不是表面涂装，而是从体内透出的生命脉络。
3. **金箔微粒悬浮**：金尘/金雨/金叶/金色花瓣在空间悬浮或从尾端/翼缘/吐息溶解。
4. **柔焦辉光**："soft-focus radiance / gentle bloom / radiant halation / luminous atmospheric haze"——bloom strength 0.50–0.68，threshold 0.60–0.68（低于写实阈值，刻意泛光）。
5. **月夜背光 halo**：7/8 张有巨大苍白/桃金月亮或日蚀位于神兽身后形成光环。

**INTERPRETATION**：鎏金风格 = "深蓝夜底 + 玉白透光兽身 + 皮下液态金 + 悬浮金箔 + 柔焦bloom"五件套，是对"华丽圣洁/神圣催眠"东方神性的材质化转译——金不是权力色（如 batch_01 的红），而是**神性自发光**。

---

## 6. 负面提示词反模式检测（taboo）

note03 双层负面结构（AGGREGATE，n=8）：
- **MJ原生 --no 强制项**：text / watermark / logo 8/8；modern buildings 8/8。
- **神兽专属 --no**：
  - 夔：`horns extra-legs solid-metal statue`（强制独腿无角、避免做成实心铜像）
  - 鹿蜀：`rider saddle armor solid-metal statue`（强制裸兽、避免骑手鞍具）
  - 烛阴：`wings`（强制无翼蛇）
  - 帝江×2：`face eyes mouth (humanoid)`（强制无面）
- **反推负面卡（非原始参数）**：解剖畸形、肢体数量错、透视错误、色彩脏污、尾数≠9、鸟体畸形等。

反模式命中检验：
- **实心金属雕像化**：3张显式 `solid-metal statue` → 反模式命中 0（作者主动规避，坚持透光玉质）。
- **额外肢体/错误肢体数**：夔独腿、帝江六腿四翼、九尾狐九尾均有严格约束 → 命中 0。
- **现代建筑侵入**：8/8 禁止 modern buildings，坚持中式古建语境 → 命中 0。
- **enabled:true 参数全零**：通过门禁（bloom/god_rays/motion_blur 启用项均填全参数）。

---

## 7. 跨批次交叉验证（vs batch_01 张艺谋红黑）

| 维度 | zhangyimou-red-black（batch_01） | shenshou-shanhaijing（本批） |
|---|---|---|
| 主导色 | 黑0.42 + 白0.33，赤0.18叙事锚点 | 青0.38 + 黄0.27，白0.20玉质 |
| 色彩功能 | 红色三选一（道具/光源/人物），物理来源 | 金色=神性自发光（皮下液态金/光晕），赤仅0.05点缀 |
| 主体 | 人物（红衣/红伞/红绸） | 神兽（龙/虎/凤/龟/狐/夔/马/蛇/帝江/鱼） |
| 光影 | 硬光分离、低饱和（mean sat 0.80同）、bloom 2/7 | 柔焦bloom 12/13、体积月光halo、god_rays 4/13 |
| 巨物尺度 | 人物压到≤5%让环境说话 | 神兽巨物+微小人/建筑反衬（同一"环境先于主体"传统） |
| 画幅 | 全4:3 | 16:9横版(圣兽) vs 3:4竖版(鎏金)混合 |
| 运动 | static（图文），P1红绸motion_blur | static（图文），仅朱雀motion_blur |

**互补结论**：batch_01 是"硬光分离+红黑叙事"的现实主义电影感；本批是"柔焦bloom+青蓝夜底+鎏金透光"的神性插画感。两批共享"巨物尺度反衬/微小人"母题与 static 图文约束，但光影哲学相反（硬光 vs 柔光泛光）、主色定位相反（红锚点 vs 金自发光）。

---

## 8. DATA_QUALITY_NOTE

1. 本批次为 **prompt-derived** 分析，所有数值为从双语提示词文本推断的 INTERPRETATION 级数据，非帧分析直采；confidence.overall = 0.60~0.62。
2. 五方正色仅在 aggregated.json 层计算（∑=1.00），hex 字符串不参与数值聚合；单图 image_*.json 无 color_system/wufang_zhengse 键。
3. **note02补充图排除说明**：slide_10貂蝉（GPT-Image-2古风赛博人物）、slide_11关羽（Cyber-Han人物）、slide_12未来海港城（建筑概念）三条偏离神兽主题，按任务要求不纳入本批；仅 image_005（=note02 slide_13 山海经九尾狐）纳入。
4. **画幅混合**：5×16:9横版（note02，1920×1080）+ 8×3:4竖版（note03，1080×1440），跨画幅比较 camera/fov 时已分别记录分辨率。
5. **双语提示词一致性**：note03 每条中文正向与 ENGLISH PROMPT 高度互译对应，以中文段为主、英文段交叉核验，未发现语义冲突。
6. hex 颜色为基于提示词画面描述与统一色盘的估算值，非取色器实测。
7. **负面双层结构**：note03 的 MJ 原生 `--no` 参数行与"画面反推负面提示词"卡（作者标注"非原始生成参数"）分开记录，后者纳入 taboo 统计但已标注为反推质量校验项。
8. duration_seconds/fps 全部 null（图文素材），camera.motion 全部 static；仅 image_003 朱雀有 motion_blur。
9. 离群值检测：无样本达到 ≥1.5×次高阈值；色温两端（白虎4200K暖黄昏 vs 玄武8500K冷月）、广角端（青龙/玄武90°）、低饱和端（九尾狐0.55 raw）均为题材驱动的合理区间端点，非数据错误。
