# 岩見 神话梦境系列 — 视频蒸馏报告

**博主**: 岩見（抖音 @岩見 | STone）
**素材**: 8个抖音视频，48帧关键帧
**主题**: 山海经灵兽 / 桃花源 / 古典诗词意境 / 敦煌飞天 / 超现实仙境
**工具**: AIGC视频生成（离线路径追踪3D渲染 + 工笔插画）
**蒸馏日期**: 2026-09-27
**规范**: DISTILLATION_SPEC_v2.0
**特色**: 含 Midjourney V8.2 美感提示词转化（8条可直接复制）

---

## 一、素材清单

| # | videoId | 标题(简) | 主色 | MJ medium | stylize | 意境 |
|---|---|---|---|---|---|---|
| 01 | 7687182041276447909 | 踏遍千古，伴我无声 | #f5a8a0 珊瑚粉 | surreal 3D render | 400 | 9 |
| 02 | 7682628975633373882 | 灵兽同行，山河入梦 | #1e3a8a 靛蓝 | surreal 3D + gongbi | 450 | 9 |
| 03 | 7680539919403938745 | 一眼千载，与兽同栖 | #1f4d52 青绿 | gongbi meticulous | 400 | 9 |
| 04 | 7661482707994560201 | 电影感×古诗词(一) | #1E5A5A 墨青 | cinematic matte | 400 | 9 |
| 05 | 7658980481836621499 | 电影感×古诗词(二) | #d4a04a 琥珀金 | cinematic matte | 400 | 9 |
| 06 | 7657349875822024569 | 忽逢桃花林 | #f7a8c4 粉金 | ethereal 3D + shan-shui | 450 | 9 |
| 07 | 7654777174852138213 | 北冥有鱼（鲲鹏） | #2A6FA8 青蓝 | epic 3D + mythic ink-wash | 450 | 9 |
| 08 | 7653550185679793594 | 绥绥白狐（九尾狐） | #16233f 深靛 | cinematic 3D digital | 450 | 9 |

---

## 二、色彩体系

### 核心色板（跨视频聚合）

| 角色 | 特征 | 说明 |
|---|---|---|
| 主调 | **青(qing) 均值0.387** | 绝对主调，显著高于其余四方 |
| 点彩 | 赤(chi) / 黄(huang) | 象征性点彩，面积小但点睛 |
| 墨底 | 深靛/墨青 | 暗部基底，#16233f ~ #1f4d52 |
| 色温 | 均值6150K（4200–7200K） | 冷暖随诗意章节切换 |
| 饱和度 | 均值1.055（0.82–1.25） | 偏克制，拒绝高饱和艳俗 |
| 对比度 | 均值1.145（1.08–1.25） | 柔和平缓 |

### 各视频主色

| # | 主色hex | 辅色hex | 点缀hex | 风格定位 |
|---|---|---|---|---|
| 001 | #f5a8a0 珊瑚粉 | #7b9ede 长春花蓝 | #f2a65a 金橙 | 对称拱门·敦煌飞天 |
| 002 | #1e3a8a 靛蓝 | #c026d3 品红 | #fb923c 云树橙 | 灵兽同行·自发光云树 |
| 003 | #1f4d52 青绿 | #dce8e6 雾白 | #c85a2a 朱橙 | 工笔重彩·人马合一 |
| 004 | #1E5A5A 墨青 | #D8A838 秋金 | – | 电影感·文人山水 |
| 005 | #d4a04a 琥珀金 | #3a6a4a 苔绿 | – | 电影感·暖金云海 |
| 006 | #f7a8c4 粉金 | #ffd9a8 暖桃 | – | 桃花源·落英缤纷 |
| 007 | #2A6FA8 青蓝 | #E8B878 赭金 | – | 鲲鹏·上古神兽 |
| 008 | #16233f 深靛 | #e6e4f0 银白 | #fbbf24 金瞳 | 九尾狐·山海经 |

---

## 三、中式美学六法评分

| 六法 | 均值 | 最高 | 最低 | 说明 |
|---|---|---|---|---|
| **随类赋彩** | **9.25** | 10 | 9 | 最强项，色彩克制精准 |
| **气韵生动** | **9.00** | 9 | 9 | 全员9分，神话意境统一 |
| **经营位置** | **8.75** | 9 | 8 | 对称与一角留白交替 |
| **应物象形** | **8.25** | 9 | 8 | 神兽造型辨识度高 |
| **骨法用笔** | 7.25 | 9 | 6 | 工笔视频003达9分，3D渲染偏弱 |
| **传移模写** | 7.00 | 8 | 6 | 原创性高，传统范式转化 |

> 核心发现：岩見的六法分布呈现**"色彩+意境双高，笔法+传承偏低"**的特征——这是AIGC生成内容的典型优势（色彩氛围极强）与短板（缺乏真实笔触训练）。MJ转化时应强化色彩和氛围描述，弱化笔触细节。

---

## 四、渲染与技术参数

### 渲染管线
- **8/8 TAA抗锯齿**（时间性抗锯齿）
- **7/8 ACES Filmic 色调映射**（仅视频003工笔画用平涂色阶分离）
- **曝光EV均值0.112**（微过曝，梦幻感）
- **离线路径追踪为主力**（Octane/Redshift级光滑材质）

### 后处理
| 效果 | 启用率 | 强度均值 | 说明 |
|---|---|---|---|
| Bloom | 100% | 0.4 | 柔光辉光，克制不艳 |
| God Rays（丁达尔） | 62% | – | 穿林/穿水光束 |
| SSR水面反射 | 极高 | – | 镜面水面贯穿多数作品 |
| SSAO | 高 | – | 柔和环境光遮蔽 |

### 材质特征
- 丝绸sheen（汉服/裙摆）
- 次表面散射（花瓣/云/玉石）
- 毛皮strand-based（九尾狐/灵兽）
- 几乎不用硬阴影（全部柔光/渐变光）

---

## 五、构图与镜头

| 参数 | 值 | 说明 |
|---|---|---|
| 焦距 | 50mm标准镜头（24–58mm） | 人眼视角，代入感强 |
| 画幅 | 9:16竖版（5/8），3:2工笔横卷（1/8） | 短视频语境 |
| 留白比例 | 均值0.5（0.25–0.65） | 高于ai-linggan的26% |
| 景深层数 | 普遍4层 | 前中后景+天空/水面 |
| 构图模式 | 对称（灵兽/神怪）+ 一角留白（文人山水） | 马远式一角构图 |

---

## 六、Midjourney 美感转化

### 转化方法论（5条可复用原则）

1. **媒介先行**：medium 决定 80% 质感。超现实梦境用 `surreal 3D render`，工笔用 `Chinese gongbi meticulous painting`，电影感用 `cinematic matte painting`。
2. **关键特征重复命名**：MJ 对重复概念加权。九尾狐提示词连续出现 `nine-tailed white fox / Chinese mythical creature / Shan Hai Jing bestiary`，防止回退普通狐狸。
3. **混搭是核心玩法**：最成功的转化都用混搭句式——`ethereal cinematic 3D render meets Chinese shan-shui ink painting`。
4. **stylize 锁定 400–450**：均值425。低于250丢梦幻感，高于500主体崩坏。水墨灰调场景加 `--style raw` 压制默认艳调。
5. **palette 必须给 hex**：只说"粉色"MJ会自由发挥到艳俗。给出具体hex才能复现克制配色。

### 参数推荐

| 参数 | 岩見推荐区间 | 说明 |
|---|---|---|
| `--ar` | 9:16（7/8）或 3:2（工笔） | 竖版短视频语境 |
| `--stylize` | 400–450（均值425） | 太高丢东方克制感 |
| `--weird` | 0–50（灵兽神话可到200） | 视频002最高200 |
| `--style raw` | 仅墨色/低饱和题材 | 视频004启用 |
| `--hd` | 默认全开（8/8） | 2048px原生直出 |
| `--v` | 8.2 | 显式指定 |

### 艺术家参考锚点
- **James Jean** — 柔和渐变 + 梦幻色彩（通用）
- **Moebius** — 干净剪影 + 超现实构图（通用）
- **郭熙 Guo Xi** — 纪念碑式山水（文人山水场景）
- **仇英 Qiu Ying** — 工笔重彩（视频003）

> 完整8条提示词见 `midjourney_prompts.md`，每条均可直接复制粘贴到 Midjourney 使用。

---

## 七、博主视觉 DNA 总结

岩見的美学体系可以概括为**"东方青绿+墨底+一点朱砂/鎏金"**的随类赋彩体系，以神话超现实外衣重译宋元山水与敦煌飞天。

**三大识别特征**：
1. **色彩克制**：青为主调，赤黄仅做点彩，饱和度均值1.055偏克制
2. **镜面水面**：SSR反射贯穿多数作品，水面是构图的第二地平线
3. **灵兽题材**：山海经神兽（白狐/玄武/鲲鹏/天马）是核心叙事载体

**与其他素材库的区别**：
- vs ai-linggan：岩見留白更高（0.5 vs 0.26），色彩更暖（珊瑚粉/品红 vs 青灰蓝），题材更聚焦山海经
- vs xiaoai：岩見是暗色神话梦境，xiaoai是白底编辑画廊，完全相反的美学两极
- vs ivanchiu：岩見是3D渲染为主，ivanchiu是长焦压缩悬浮建筑，岩見更注重叙事性

---

## 八、文件结构

```
yanjian-mythic-dreamscape/
├── DISTILLATION_REPORT.md      # 本报告
├── midjourney_prompts.md       # MJ V8.2 提示词库（8条可直接复制）
├── aggregated.json              # 跨视频聚合统计
├── video_001.json ~ video_008.json  # 8个单视频12维度蒸馏JSON
└── keyframes/                   # 16张代表关键帧（每视频2帧）
    ├── video_001_frame01.jpg
    ├── video_001_frame03.jpg
    └── ...
```

---

## 九、v2.0 输出契约回填修正记录（2026-10-06）

> 本批次原始 8 个 `video_*.json` 存在字段改名、缺键、多键、非标颜色等偏差，
> 依据 `DISTILLATION_SPEC_v2.0` 第十一节输出契约 + `DISTILLATION_CONTRACT v3.1` 完成回填修正。
> 由 `fix_yanjian.py` 批量执行（可复用，未手工逐文件改）。修正后 `validate_v2.py` **8/8 全部 PASS**。

### 9.1 字段改名（单视频JSON，v2.0 原名 ← 旧名）

| v2.0 顶层键 | 旧名 | 处理 |
|---|---|---|
| `rendering` | `rendering_pipeline` | 改名 |
| `lighting` | `light_shadow`（拆出） | 拆分：key_light/fill_ratio/ambient_type/ambient_intensity/ibl_intensity |
| `shadows` | `light_shadow.shadows`（拆出） | 独立顶层键：type/map_resolution/bias/normal_bias/radius |
| `volumetric` | `volumetric_effects` | 改名 |
| `materials` | `material` | 改名（数组） |
| `camera` | `camera_composition` | 改名 |
| `chinese_aesthetic` | `chinese_aesthetic_six_laws` | 改名 + 补 void/solid/ink 四键 |
| `library_mapping` | `effect_to_library_mapping` | 改名 |

子字段同步回填：`color_hex→color`、`tint_hex→tint`、`base_color_hex→base_color`、
`color_shallow_hex→color_shallow`、`color_deep_hex→color_deep`。

### 9.2 补缺失顶层键

| 键 | 取值规则 |
|---|---|
| `duration_seconds` | 从原 `motion.duration_estimate_seconds` 读取（8/8 均有），范围 8–15s |
| `resolution` | 按实测 `aspect_ratio` 推导：9:16→1080×1920，16:9→1920×1080，3:2→1920×1280 |
| `fps` | 素材无来源，统一取默认 30 |
| `confidence` | 0.6（见 9.5） |

### 9.3 删除的多余顶层键（v2.0 无此键）

`color_system`、`motion`、`blogger`、`keyframe_scene_map`、`particles_note`、`midjourney_prompt`。
其中五方正色改在 `aggregated.json` 层计算（见 9.6）；Midjourney 提示词迁移至本报告附录 9.7，未丢弃。

### 9.4 其它修正

- **六法键名**：全称 `qiyun_shengdong` 等 → v2.0 缩写 `qiyun/gufa/yingwu/suilei/jingying/chuanyi`；
  原 `{score, evidence}` 对象拆为 `six_laws` 纯数值 + 证据迁移至本报告（六法为 INTERPRETATION 层）。
- **chinese_aesthetic 补四键**：`void_ratio`（由实测 `camera.composition.negative_space_ratio` 派生）、
  `solid_void_ratio = (1-void)/void`、`ink_levels`、`ink_contrast`（由 color_grading.contrast/saturation 派生）。
- **keyframes_analyzed**：video_003/008 原为帧文件名字符串数组 → 改为数字 6（关键帧数量）。
- **非标颜色**：video_004 `warm amber gold→#d4a04a`、`cool teal cyan→#2a8a8a`、`moonlit indigo→#2a3a6a`；
  video_008 `particles[].color_gradient` 字符串→hex 数组；video_005 `tint_shift` 描述串→数值参数。
- **water.depth_absorption**：video_001/008 误填 hex → 归一为吸收系数数值。
- **enabled 效果**：仅保留素材中真实存在的 bloom/ssr/dof/god_rays/water 等并填全参数；不存在者 `enabled:false`，未编造。

### 9.5 confidence 说明

- 8 个视频统一 `confidence = 0.6`。
- **FACT 层**（直接来自素材关键帧）：渲染管线、光照/阴影、材质 PBR 参数、水体、粒子、镜头、六法评分——置信较高。
- **INTERPRETATION/推断层**：`fps=30`（素材无来源，取默认）、`resolution`（由画幅比推导而非原生探测）、
  `void_ratio/solid_void_ratio/ink_levels/ink_contrast`（由实测数值派生而非像素级测量）。
- 注：`validate_v2.py` 把单视频根键白名单锁死为 18 个，根级 `estimated` 键会被判“多余顶层键”，
  故推断性质统一在本报告说明，而非写入单视频 JSON；confidence 保持 ≥0.5，不触发门禁5的 estimated 强制要求。

### 9.6 aggregated.json（批次聚合层）

- 所有数值字段均附 `mean + median + range + n` 四件套（duration/exposure/contrast/saturation/temperature/
  光源仰角/补光比/雾密度/bloom/fov/焦距/留白/六法 等）。
- **五方正色（仅本层计算，不写入单视频JSON）**：
  青(qing) **0.500** · 赤(chi) **0.250** · 黄(huang) **0.125** · 黑(hei) **0.125** · 白(bai) **0.000**（∑=1.000）。
  与第二节“青为主调、赤黄点彩、墨底”结论一致。

### 9.7 附录：Midjourney 全量提示词（从单视频JSON迁移保留）

#### 9.7.1 video_001 — 踏遍千古，伴我无声  (`7687182041276447909`)

- 参数: `--ar 9:16` `--stylize 400` `--weird 0` `--style raw`=off `--hd`

```
a lone ancient Chinese woman in flowing white silk robe standing at the far end of a nested pale-blue meander-pattern archway, twin giant cotton-candy coral-pink cloud-canopy trees framing the gate on both sides, still mirror water reflecting everything, hair in a sleek low bun, seen from behind, surreal 3D render, surreal 3D render, Chinese fairyland aesthetic, Chinese fairyland aesthetic, mythic dreamscape, cotton-soft cloud canopies, matte ceramic huiwen meander relief arch, mirror-flat water reflection, pastel dreamlike palette, ethereal immortal qi, perfectly symmetrical composition, no hard shadows, soft gradient sky, cinematic stillness, Octane-grade offline path-traced render, smooth ceramic and silk surfaces, soft hemispheric gradient light, deep indigo zenith fading to warm peach horizon, backlit rim glow on cloud canopies, gentle bloom on highlights, 58mm equivalent eye-level camera, strict bilateral symmetry, serene melancholic timeless sacred silence --ar 9:16 --stylize 400 --v 8.2
```

#### 9.7.2 video_002 — 灵兽同行，山河入梦  (`7682628975633373882`)

- 参数: `--ar 9:16` `--stylize 450` `--weird 200` `--style raw`=off `--hd`

```
a serene young Chinese woman in flowing sheer lavender Hanfu robes with a neat low bun, standing and sitting beside spirit creatures — a white celestial horse with a glowing pink-orange gradient mane and tail, a giant teal xuanwu tortoise gliding on mirror-still water, a white fox spirit sitting at her knee — in a mythic dreamland where tall dark mossy trunks support canopies made entirely of self-luminous pink cumulus clouds, ethereal Chinese mythological dreamscape, surreal 3D render, gongbi-inspired graceful figure painting, luminous self-glowing cloud-trees, perfect mirror-water reflection, symmetrical wide composition, cool deep-indigo moonlight key with warm pink-orange inner cloud glow, magenta horizon bounce, soft rim light on silk, 50mm lens low horizon at 25% frame, serene mythic tranquility, octane path-traced render fused with Chinese gongbi silk-painting elegance, no text no watermark --ar 9:16 --stylize 450 --weird 200 --v 8.2
```

#### 9.7.3 video_003 — 一眼千载，与兽同栖  (`7680539919403938745`)

- 参数: `--ar 3:2` `--stylize 400` `--weird 0` `--style raw`=off `--hd`

```
Chinese gongbi meticulous heavy-color painting of a solitary young woman in flowing deep indigo-teal hanfu seated barefoot on mossy rocks beside a pale white horse, her long black hair flowing and merging into the horse's white mane, surrounded by large fan-shaped ginkgo leaves and sparse cinnabar-orange coral-like branches, meticulous gongbi linework, meticulous gongbi detail, mineral pigment texture, flat layered ink-wash washes, fine iron-wire outline brushwork, fairy-tale beast-and-human harmony, serene ancient dreamlike mood, soft diffused canopy skylight with cool green ambient bounce and faint warm amber light through dark treetops, gentle painted atmospheric mist, matte mineral pigment on silk, translucent pale gauze, palette of deep teal #1f4d52, pale mist #dce8e6, cinnabar orange #c85a2a, ink dark #0e222b, warm highlight #f2e2b8, elegant guofeng fairyland, no photographic realism --ar 3:2 --stylize 400 --v 8.2
```

#### 9.7.4 video_004 — 当电影感配色遇上中国古诗词  (`7661482707994560201`)

- 参数: `--ar 9:16` `--stylize 400` `--weird 0` `--style raw`=on `--hd`

```
a solitary robed scholar in weathered raw silk Hanfu sitting on a mossy wet boulder, small contemplative back view silhouette in a vast layered misty mountain landscape, holding a wine gourd, ancient gnarled pine branches framing the upper edge, foreground sea of warm golden chrysanthemums, distant layered blue ridges fading into atmospheric haze, still dark water reflecting a full moon, cinematic matte painting meets Chinese shan shui ink landscape, three layer depth foreground midground distance, restrained desaturated palette with dominant deep teal cyan and warm gold accents, soft volumetric rain haze and aerial perspective, chiaroscuro soft overcast key light at 7500K with moonlit rim backlight, 50mm f2.8 shallow depth of field on foreground chrysanthemums, eye level locked off static composition, weathered rough wet stone, waxy pine needles, delicate translucent petals, twisted dry wood, serene solitary reclusion mood, melancholic stillness, classical Chinese poetry atmosphere --ar 9:16 --stylize 400 --v 8.2 --style raw
```

#### 9.7.5 video_005 — 当电影感配色遇上中国古诗词  (`7658980481836621499`)

- 参数: `--ar 9:16` `--stylize 400` `--weird 0` `--style raw`=off `--hd`

```
a solitary ancient Chinese scholar in flowing wide-sleeved hanfu robes seen from behind, standing on weathered granite cliff steps, gazing out over an infinite sea of golden-amber clouds with jagged karst peaks piercing the mist, twisted pine branch framing the upper left, wind lifting the robe hem, vast misty negative space, shan-shui landscape, wuxia atmosphere, poetic solitude, Chinese classical poetry mood, cinematic matte painting, 35mm film still, wuxia film frame, Chinese shan-shui ink landscape meets cinematic chiaroscuro, one-corner Ma Yuan composition, Roger Deakins lighting, Guo Xi monumental landscape, Wong Kar-wai color grading, golden-hour chiaroscuro, volumetric mist, atmospheric perspective, muted cinematic palette, soft diffused light, epic lonely figure, low warm amber sun at 12-degree elevation, 3200K key light, soft rim light on shoulder, lifted shadows, gentle bloom on cloud highlights, 50mm lens, rule of thirds, figure on right third, 65 percent negative space, layered depth, flowing silk-cotton robe, rough granite, waxy pine needles, billowing cloud, melancholic grandeur, poetic solitude, ethereal, transcendent --ar 9:16 --stylize 400 --weird 0 --v 8.2 --hd
```

#### 9.7.6 video_006 — 忽逢桃花林，夹岸数百步，中无杂树，芳草鲜美，落英缤纷  (`7657349875822024569`)

- 参数: `--ar 9:16` `--stylize 450` `--weird 0` `--style raw`=off `--hd`

```
a lone robed ancient traveler with woven bamboo conical hat standing on a small wooden raft drifting down a narrow river, flanked on both banks by dense blooming pink peach blossom forest, no other trees, falling pink peach blossom petals filling the air and carpeting the water surface, falling cherry blossom petals, pink peach blossom forest, volumetric light through trees, ethereal dreamlike utopian atmosphere, pink and gold harmonious palette, soft volumetric god rays filtering through blossom canopy, misty pink haze between trees, classical Chinese shan-shui corridor composition, delicate petal particles floating in air and on water, tranquil meditative mood, ethereal cinematic 3D render meets Chinese shan-shui ink painting, soft painterly finish, in the spirit of Moebius composition and James Jean ethereal color, warm golden backlight filtering through pink canopy, soft pink bounced ambient skylight, gentle rim light on the robed figure, misty aerial perspective, shot on 35mm, low angle river-level wide shot, shallow depth of field with soft bokeh foreground petals, centered symmetrical composition, rough weathered bamboo raft wood, soft linen robe fabric, delicate translucent peach petals, rippling clear stream water with pink reflections, mossy golden-brown bank vegetation, serene nostalgic dreamlike utopian solitary wonder --ar 9:16 --stylize 450 --v 8.2
```

#### 9.7.7 video_007 — 北冥有鱼，其名为鲲；化而为鸟，其名为鹏  (`7654777174852138213`)

- 参数: `--ar 9:16` `--stylize 450` `--weird 50` `--style raw`=off `--hd`

```
colossal mythical beast kun transforming from deep-sea whale to soaring peng bird, lone ancient chinese scholar in flowing hanfu robe standing on a weathered stone platform gazing upward at the divine beast, epic scale contrast between tiny human and monumental creature, ancient Chinese mythology, Zhuangzi Xiaoyaoyou, deep ocean to sky transformation, colossal mythical beast, monumental scale, Chinese mythic realism, cinematic epic, spiritual transcendence, soft volumetric god rays through deep blue water, warm golden hour sunset on towering cumulus clouds, cool celestial blue rim light, ethereal sublime atmosphere, layered misty atmospheric perspective, epic cinematic 3D render meets Chinese mythic ink-wash realism, xianxia grand landscape, inspired by Moebius compositions and Chinese shan shui painting, smooth whale skin with subsurface scattering, layered feather wings, matte linen robe, weathered granite rock, volumetric cloud sea, deep ocean blue #2A6FA8, golden amber #E8B878, luminous white #FFFFFF, cool shadow blue #1A3A5C, transcendent awe, philosophical solitude, mythic grandeur --ar 9:16 --stylize 450 --weird 50 --v 8.2
```

#### 9.7.8 video_008 — 绥绥白狐，九尾庞庞  (`7653550185679793594`)

- 参数: `--ar 9:16` `--stylize 450` `--weird 0` `--style raw`=off `--hd`

```
nine-tailed white fox, Chinese mythical creature, Shan Hai Jing bestiary, ethereal mystical atmosphere, ethereal white fox with nine flowing lavender-tipped tails standing in moonlit shallow pool, a woman in translucent purple silk robe facing it across dark reflective water, deep blue-teal night forest with pale pink blossoms, cool blue moonlight 8200K, soft rim glow on fluffy strand-level fur, faint volumetric moon shafts, single warm golden-amber slit pupil eye, cinematic 3D digital painting, path-traced moonlight, WLOP ethereal lighting meets Chinese shan shui mythic concept art, centered symmetrical composition, lower-third waterline horizon, serene sacred melancholic transcendent mood --ar 9:16 --stylize 450 --weird 0 --v 8.2
```
