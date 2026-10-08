# 素材库实证索引（Evidence Index）

> 本文件是 `distillation/` 素材库与 `modules/` 核心决策模块之间的关联层。
> 各模块的实证章节均为蒸馏**观察值**，可追溯到具体视频/图片素材；观察值不是阈值（阈值见规则登记簿 `rules/` 与 `guidelines/`）。

## 素材批次总览

| 批次ID | 来源 | 类型 | 规模 | 核心方向 | distillation路径 |
|---|---|---|---|---|---|
| `fengling` | 风铃Muse | 教程视频 | 1视频 | 中式巨构/云海天宫/AI生成流程 | `distillation/fengling-megastructure/` |
| `ivanchiu` | IVAN CHIU | Midjourney图文 | 11张 | 悬浮玉岛/不可能建筑/长焦压缩 | `distillation/ivanchiu-cloud-palace/` |
| `ai-linggan` | Ai灵感主义 | 抖音视频 | 15视频/30关键帧 | 电影感场景/东方仙境/未来城市 | `distillation/ai-linggan-cinematic-scenes/` |
| `xiaoai` | 小艾不迟到(AIGC) | 抖音视频 | 11视频/22关键帧 | 前端动效/交互设计/Vibe Coding | `distillation/xiaoai-frontend-motion/` |
| `yanjian` | 岩見(抖音 @岩見) | AIGC神话梦境视频 | 8视频/48帧分析(仓库留存16关键帧) | 山海经灵兽/桃花源/敦煌飞天/青绿墨底/镜面水面 | `distillation/yanjian-mythic-dreamscape/` |
| `zhangyimou` | 马克兔Mactools | 抖音图文 | 7组提示词 | 红黑色彩叙事/人物5-10%/红色功能三选一 | `distillation/zhangyimou-red-black/` |
| `shenshou` | 星辰鲸起+X-Pem | 抖音图文 | 13组提示词 | 四圣兽/鎏金山海经/神兽材质/金自发光 | `distillation/shenshou-shanhaijing/` |
| `xingudian` | 纸盒子的灵感+九州_AIGC | 抖音图文 | 11样本(4prompt+7artwork) | 新古典幻想/东方解构/白金珍珠/kintsugi | `distillation/xingudian-jiegou/` |
| `cloud-palace` | 公子慕辰+Aurora MJ等 | 抖音视频 | 4视频/58关键帧 | 仙宫云端/云海天宫/中轴对称/体积光/极缓运镜 | `distillation/cloud-palace-aesthetic/` |
| `oriental-giant` | 灵犀AIGC | 抖音图文 | 8组提示词 | 东方巨物/巨大自然物当舞台/人物~10%/前中后景三层 | `distillation/oriental-giant-objects/` |
| `lighting-pvalue` | 浮帧纪事 | 抖音图文 | 8样本(14artwork去重) | MJ光影p值技术/散景虹彩高反差/CAS首个技术参数类批次 | `distillation/lighting-pvalue-technique/` |
| `fulan` | 2015浮岚 | 抖音图文+视频 | 28样本(21image+7video, 2redundant) | 暗黑国风/极繁主义/装饰主义/恐怖美学/鬼感/加藤彩风 | `distillation/fulan-aigc-works/` |

## 模块 ↔ 素材关联矩阵

| 模块 | fengling | ivanchiu | ai-linggan | xiaoai | yanjian | zhangyimou | shenshou | xingudian | cloud-palace | oriental-giant | lighting-pvalue | fulan | 实证强度 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `color.md` 色彩体系 | ○ | ◎ | ◎ | ◎ | ◎ | ◎ | ◎ | ◎ | ◎ | ◎ | ○ | ◎ | 强（10批量化数据） |
| `spatial.md` 空间秩序 | ○ | ◎ | ◎ | ○ | ◎ | ◎ | ○ | ○ | ◎ | ◎ | ○ | ◎ | 强（7批量化数据） |
| `void_solid.md` 虚实关系 | ○ | ○ | ◎ | ◎ | ◎ | ○ | ○ | ○ | ◎ | ○ | ○ | ○ | 强（4批量化数据） |
| `proportion.md` 比例 | ○ | ○ | ◎ | ○ | ○ | ◎ | ○ | ○ | ○ | ◎ | ○ | ○ | 中（5批量化数据） |
| `material.md` 材料质感 | ○ | ◎ | ◎ | ○ | ◎ | ○ | ◎ | ◎ | ○ | ○ | ◎ | ◎ | 强（7批量化数据） |
| `light_shadow.md` 光影 | ○ | ◎ | ◎ | ○ | ◎ | ◎ | ◎ | ○ | ◎ | ◎ | ◎ | ◎ | 强（10批量化数据） |
| `motion.md` 运动动势 | ○ | ○ | ◎ | ◎ | ○ | – | – | – | ○ | – | – | ○ | 强（3批量化数据） |
| `interaction.md` 交互语义 | – | – | – | ◎ | – | – | – | – | – | – | – | – | 中（1批前端交互数据） |
| `time.md` 时间感 | ○ | ○ | ◎ | ○ | ○ | – | – | – | ○ | – | – | ○ | 弱（镜头时长间接） |
| `taboo.md` 禁忌 | – | – | ◎ | ◎ | ○ | ○ | ○ | ○ | – | ○ | – | ◎ | 中（反模式检测，2批量化） |

> ◎ = 有量化实证数据；○ = 有定性参考；– = 无直接关联

## 核心实证结论（跨批次交叉验证）

### 色彩
- **冷调主导**：ai-linggan 冷调9/15，主色`#2c4a5e`青灰蓝；xiaoai 10/11为6500K中性白
- **赤色压制**：ai-linggan 五方正色中赤仅9.9%，青28%＞黑24.8%＞白19.9%＞黄17.4%＞赤9.9%
- **白底美学**：xiaoai 11/11共享`#FFFFFF`paper-white基底，点缀色面积<15%
- **赭金点缀**：ai-linggan 唯一暖色`#d89048`赭金占15%，用于建筑/光源

### 空间
- **中轴线统治**：ai-linggan 93%（14/15）使用中轴线构图
- **景深4-5层**：ai-linggan 均值4.7层（范围4-5）
- **留白26%**：ai-linggan 均值0.26（范围0.14-0.38），偏"满构图"
- **对称度0.58**：ai-linggan 均值，非严格对称但有秩序感

### 光影
- **体积光100%**：ai-linggan 15/15全员启用体积光
- **丁达尔67%**：ai-linggan 10/15有丁达尔效应
- **低角度光源**：ai-linggan 光源仰角15°-45°，营造长阴影和光束
- **柔光阴影**：ai-linggan 全部PCFSoft软阴影

### 运动
- **drone_forward主导**：ai-linggan 15/15覆盖，10/15为主导镜头，平均占比36%
- **镜头3.41s**：ai-linggan 平均镜头时长，慢节奏长镜头
- **duration 900ms**：xiaoai 全局duration中位数（76段样本）
- **easing power2**：xiaoai 首选（23次）＞linear（13）＞power3（11）
- **stagger 60ms**：xiaoai 中位数（范围20-200ms）

### 交互
- **autoplay全覆盖**：xiaoai 11/11有自动播放循环作为基底
- **drag 6/11**：拖拽旋转/平移，带惯性（damping 0.95）
- **scroll 5/11**：滚动驱动时间线/视差
- **hover 5/11**：悬停tilt（rotateY 20deg/rotateX 12deg）
- **可访问性缺失**：xiaoai 仅1/11有reduced-motion降级，8/11纯鼠标无键盘

### 跨批次对照：yanjian ↔ ai-linggan

> 本节区分**量化事实**（直接取自 aggregated.json / color-system.json / spatial-system.json）与**解释性结论**（基于事实的推断，可被后续批次推翻）。

**量化事实**

| 维度 | yanjian | ai-linggan | 关系 |
|---|---|---|---|
| 五方正色·青 | 0.387（AGGREGATE，n=6） | 0.28（0.22–0.35，n=15） | 同向，yanjian 更高 |
| 五方正色·赤 | AGGREGATE 均值0.25（n=6）；median 0.225；剔除 video_006 后 0.19 | 0.0987（0.04–0.20，n=15） | 需按题材分流，不可直接比较 |
| 留白比例 | 均值0.50（0.25–0.65，n=8） | 均值0.26（0.14–0.38，n=15） | 约2倍差，区间仅在0.25–0.38重叠 |
| 景深层数 | 均值3.875（3–4） | 均值4.7（4–5） | yanjian 略少 |
| 体积光/辉光基底 | Bloom 100%（强度0.4）、God Rays 62% | 体积光100%、丁达尔67% | 两批独立同向 |

**解释性结论**

- **"青为主调"是目前唯一获两批独立量化支持的色彩结论**：0.387 与 0.28 均为各自五方正色首位。
- **yanjian 的赤不构成"普遍大面积用赤"（INTERPRETATION）**：0.25 是 6 样本算术均值，被单一离群样本抬高——FACT：`video_006.json`（桃花源，主色粉金 `#f7a8c4`）chi=0.55，为次高值的约1.8倍；六样本 median 仅 0.225，剔除 video_006 后均值降至 0.19，4/6 视频 ≤0.25。因此报告正文"赤/黄仅作面积小的象征性点彩"对神话青绿题材成立，与 AGGREGATE 0.25 不构成事实冲突。
- **"赤色压制"仅对 ai-linggan 成立，不可跨批次推广（INTERPRETATION）**：取值时须按批次与题材分流，桃花源类暖调题材不适用压制结论。
- **留白不存在统一推荐值**：0.5 与 0.26 分属"一角留白"与"满构图"两种题材策略，取均值会同时偏离两者；建议按题材选择而非聚合。
- **"体积光+丁达尔为高频基底"获两批交叉验证**，是本索引中跨批次一致性最强的光影结论。

**DATA_QUALITY_NOTE（上游数据，仅记录不修）**

- yanjian 的 `wufang_zhengse_distribution` 语义为**五方正色面积占比**（六个数值样本各自五色之和均为 1.00）。
- `video_003.json` / `video_005.json` 的该字段存的是 hex 色值字符串而非数值分布，故被 `aggregated.json` 的色彩均值排除——五方正色的有效样本数因此为 **n=6**，而 `overview.total_videos` 仍记为 8。
- n=6 只限定于五方正色数据；留白、景深等字段的样本数仍为 n=8。
- 本条仅记录上游数据质量问题，不修改 `aggregated.json`、video JSON 或蒸馏 pipeline。

### 红黑色彩叙事（zhangyimou 跨批次交叉验证）
- **赤色是叙事变量而非点缀**：zhangyimou 红色严格三选一（道具2/光源2/人物2/无1），与 ai-linggan 赤色仅9.9%形成对比——ai-linggan赤色是点缀，zhangyimou赤色是叙事锚点，每图红色功能唯一且100%有物理来源（布料/伞/灯笼/服装）
- **黑底美学**：zhangyimou 五方正色黑≈42%为主导（黑＞白33%＞赤18%），与 ai-linggan 青28%＞黑24.8%不同；zhangyimou 是"黑底+赤锚点"，ai-linggan 是"青灰冷调"
- **人物极小化**：zhangyimou 大景人物≤5%，配文明确5%-10%规则"先让环境说话"
- **静态构图规范**：zhangyimou 全部 static（图文），与 ai-linggan drone_forward 15/15 互补——静态单命题构图 vs 动态运镜

### 神兽鎏金美学（shenshou 跨批次交叉验证）
- **金是神性自发光**：shenshou 鎏金出现率10/13，五方正色黄0.27+青0.38主导，金为"皮下液态金+悬浮金箔+柔焦bloom"五件套神性插画美学，与 zhangyimou 红色物理来源（布料/伞/灯笼）形成本质区别——金是自发光神性色，红是实体叙事色
- **神兽材质体系**：shenshou materials覆盖金属(鎏金/青铜)、毛发(狐尾/马鬃)、鳞片(龙/鱼)、羽毛(鹤)、玉石五类，是CAS库中材质维度最丰富的批次
- **柔光Bloom主导**：shenshou 12/13启用Bloom光晕（03鎏金系列高频"柔焦光辉/发光大气薄雾"），与 zhangyimou 硬自然光/ crisp red-black-white separation 形成柔光vs硬光对比
- **负面提示词反模式**：shenshou 03系列8条全部含双语负面提示词，taboo反模式"额外肢体/解剖畸形/现代建筑"命中0，是负面工程最完整的批次

### 新古典解构（xingudian 跨批次交叉验证）
- **异质批次双峰分布**：xingudian 05角色组(4条，白金/冰晶/黑红/沙漠/雨林4色系) vs 08风景组(7条，日落橙红/墨黑/鎏金解构)，色温双峰4075K vs 3557K，聚合按题材分流不取整体均值
- **透明材质与kintsugi**：xingudian 05高频透明材质/羽毛/大理石/珍珠/冰晶，08核心为kintsugi金裂/青铜浑仪/玉石解构，是CAS库中唯一覆盖"修复美学"(kintsugi)的批次
- **confidence三来源混合**：xingudian 是唯一同时含 prompt-derived(4) / caption-derived(1) / frame-analyzed(6) 三种证据来源的批次，08无图内提示词仅靠配文+画面视觉分析
- **低角度仰视角色**：xingudian 05全部低角度仰视角色构图，与 shenshou 神兽主体平视/仰视、zhangyimou 大景俯视形成角色构图参照

### 仙宫云端意境（cloud-palace 跨批次交叉验证）
- **云海天宫中轴对称**：cloud-palace 空间维度◎，06中轴对称7/17帧，全部4条高频云海/悬浮建筑/大远景极小人物(<5%)，与 ai-linggan 中轴线93%形成跨批次验证——东方仙境题材中轴对称是稳定结论(≥2批独立同向)
- **体积光与丁达尔**：cloud-palace 光影维度◎，06鎏金天宫体积光/Bloom高频，与 ai-linggan 体积光100%/丁达尔67%形成跨批次验证
- **极缓运镜美学**：cloud-palace 全部4条为极缓dolly_in/orbit/pan (speed 0.2-0.3, ease_in_out)，与 ai-linggan drone_forward主导(平均占比36%)形成慢运镜vs航拍运镜对比；cloud-palace是CAS库中唯一frame-analyzed视频批次有实际camera.motion数据的非yanjian批次
- **金色谱系跨批次**：cloud-palace 金色三态——01青绿(无金)、04白金(冷金)、06鎏金(暖金自发光)、07晨昏暖金(环境金)，与 shenshou 神性自发光金、ai-linggan 赭金点缀(#d89048, 15%)构成完整金色谱系
- **视频06配文承诺与实际不符FACT**：06配文明确"分享仙侠类风格提示词"但17帧全部无提示词文字，仅水印"Aurora MJ | LibTV"，所谓分享走视频外渠道

### 跨批次色彩谱系总览（11批实证）
- **赤色谱系**：zhangyimou 赤18%(叙事锚点) ＞ cloud-palace 赤12%(07朱红) ＞ ai-linggan 赤9.9%(点缀) ＞ yanjian 赤0.19(剔除离群后) ＞ shenshou 赤5%(朱雀)
- **金色谱系**：shenshou 黄27%(神性自发光) ＞ cloud-palace 黄24%(环境金) ＞ xingudian 黄22%(kintsugi/沙金) ＞ ai-linggan 赭金15%(点缀)
- **青色谱系**：shenshou 青38%(青龙/玉白) ＞ yanjian 青0.387(青绿墨底) ＞ ai-linggan 青28%(青灰蓝) ＞ cloud-palace 青22%(云海碧蓝) ＞ zhangyimou 青5%(几乎无青)
- **黑色谱系**：zhangyimou 黑42%(黑底主导) ＞ xingudian 黑18%(墨黑解构) ＞ yanjian 黑10%(深蓝夜底) ＞ lighting-pvalue 黑10%(暗调背景) ＞ cloud-palace 黑9%(深景) ＞ oriental-giant 黑5%(自然物低饱和)

### 东方巨物美学（oriental-giant 跨批次交叉验证）
- **人物占比CAS库最一致**：oriental-giant 人物占比 mean 9.1%（range 3%–15%），8组全部~10%，是CAS库中人物占比一致性最高的批次。与 zhangyimou 大景人物≤5%、cloud-palace 极小白衣人<5%形成"10%巨物舞台"vs"5%环境压倒"的尺度谱系
- **前中后景三层覆盖率100%**：oriental-giant 8组全部明确标注前中后景三层结构，depth_layers恒为3，是CAS库中三层结构最规范的批次
- **巨大单一自然物当舞台**：核心结构方法论（FACT）——【巨大单一自然物】当舞台+人物极小化，8组覆盖花(粉浪/牡丹/蒲公英)/叶(雨荷/青叶)/水(碧伞飞瀑)/贝壳(云壳弈局)/银杏(金杏红衣)五类巨物
- **8组8色系低饱和自然物色彩**：oriental-giant 五方正色白0.38＞青0.32＞黄0.15＞赤0.10＞黑0.05，与 shenshou 鎏金高饱和、zhangyimou 红黑高对比形成低饱和自然物色彩体系
- **满铺式流动构图**：巨物旋转铺满画面，视线随巨物呈旋涡状汇聚，与 ai-linggan 中轴线统治、cloud-palace 中轴对称形成"流动满铺"vs"对称秩序"的构图对比

### 光影p值技术（lighting-pvalue — CAS库首个技术参数/方法论类批次）
- **CAS库首个技术效果批次**：lighting-pvalue 不是主题美学批次，而是记录 MJ personalization(p值) 光影技术产生的视觉效果分类。核心价值在p值效果分类而非主题叙事
- **p值参数代码未获取（FACT）**：14张内容图全部为纯artwork，无任何p值参数代码或文字说明，仅水印。p值代码可能在评论区/主页简介。本批为p值效果视觉反推分析，confidence全部frame-analyzed(0.70-0.75)
- **p值效果七类分类**：金色散景光斑87.5%(7/8)、皮肤通透SSS 87.5%(均值0.594最高0.8)、虹彩折射50%、高反差逆光37.5%(contrast 1.35-1.45)、水面波光caustics 37.5%、暖金光晕/god rays 12.5%、青冷调散景12.5%
- **光影维度◎最强**：lighting-pvalue 是CAS库中光影维度量化最聚焦的批次——Bloom启用率、SSS均值、景深极浅率、散景类型分布均有明确统计。与 ai-linggan 体积光100%/丁达尔67%形成"p值散景虹彩"vs"体积光丁达尔"的光影技术谱系
- **近景人像vs巨物远景的极端对比**：lighting-pvalue 全部近景人像/特写(9:16竖版)，与 oriental-giant 全部横版巨物远景(16:9)形成CAS库中景别两极
- **金色散景vs鎏金自发光的跨批次对比**：lighting-pvalue 金色散景(背景虚化光斑) vs shenshou 鎏金自发光(兽身皮下液态金) vs cloud-palace 环境金(晨昏暖金) vs ai-linggan 赭金点缀——金色在CAS库中有四种完全不同的实现路径

### 暗黑国风极繁主义（fulan — 2015浮岚全作品，CAS最大单作者批次）
- **CAS库最大单作者批次**：fulan 含28样本（21 image + 7 video，2 redundant壁纸对），是CAS库中单一作者样本量最大的批次，覆盖暗黑国风/极繁主义/装饰主义/恐怖美学/山海经/巴洛克/时尚拼贴/蒸汽朋克8种风格标签
- **视频内容 caveat（FACT）**：7条视频经帧分析确认非2015浮岚AIGC艺术内容（理发教程/数码评测/vlog/舞台/汽车评测/产品分享/天气预报），美学结论基于21个image样本。视频保留在批次中作为完整作品记录但不参与美学聚合
- **暗黑国风三色体系**：fulan 五方正色黑0.28＞青0.22＞白0.18＞黄0.17＞赤0.15。黑底主导+赤红点缀+金色装饰的三色体系，与 zhangyimou 黑42%红黑现实主义形成"黑底装饰"vs"黑底叙事"的对比；赤0.15在浮岚是恐怖/装饰色（赤红瞳孔/猩红背景），在zhangyimou是功能色（道具/光源/人物三选一）
- **极繁主义vs极简恐怖的两极**：fulan 内部存在极端两极——当世界回望/加藤彩/繁华为极繁主义（留白极低≈0，满铺装饰），幽思(note005)/夜话为极简恐怖（高留白+单一高饱和色）。这是CAS库中唯一同时覆盖极繁与极简两极的批次
- **恐怖美学/鬼感符号库**：fulan 是CAS库中taboo维度◎最强批次（恐怖美学5样本：见诡巨鬼/幽思赤红瞳孔/幽思超现实樱桃/幽思纪念碑巨面/当世界回望多眼骷髅），鬼面/巨鬼/幽鬼构成完整鬼感符号库，与 ai-linggan 仙境正向美学形成CAS库"暗黑恐怖"vs"光明仙境"的题材两极
- **巨物尺度跨批次对比**：fulan 见诡（浓雾仰望金色铆钉巨鬼+悬崖小人）和幽思巨面（纪念碑式人面侧脸+底部一排黑色兜帽小人）是超现实巨物+极端尺度对比，与 oriental-giant 自然巨物+人物10%形成"超现实恐怖巨物"vs"自然浪漫巨物"的对比
- **金色装饰vs神性自发光**：fulan 金色为装饰金（金缕/金饰角冠/金色放射头光/铆钉）和轮廓光金，与 shenshou 鎏金自发光（兽身皮下液态金）形成"表面装饰金"vs"内部自发光金"的材质对比
- **加藤彩风格影响**：fulan image_001 直接以"加藤彩"命名，极繁主义浮世绘+孔雀羽毛+金缕装饰+裸女，是CAS库中唯一明确标注受加藤彩(Aya Kato)装饰主义风格影响的样本

## 使用方式

1. **参数溯源**：模块实证章节中的每个观察值都标注来源批次与样本量，可在本索引找到对应distillation路径
2. **新批次接入**：新增distillation批次后，更新本索引的关联矩阵和核心结论
3. **参数更新流程**：新批次数据 → 更新distillation/ → 更新本索引 → 更新对应modules的实证章节；要把某个观察值升级为阈值，先把它登记进规则登记簿 `rules/`（含出处与置信度），而不是写在文档里
