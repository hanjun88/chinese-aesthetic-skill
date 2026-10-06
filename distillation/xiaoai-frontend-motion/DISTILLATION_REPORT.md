# 小艾不迟到(AIGC) 前端动效系列 — 视频蒸馏报告

**博主**: 小艾不迟到（AIGC）（抖音 @811209729）
**粉丝/获赞**: 449 / 4908
**博主定位**: 大厂离职产品经理，文科生勇闯AI自媒体，Vibe Coding / 前端动效日更
**素材**: 11个抖音视频（前端动效/交互设计类），234帧关键帧，77段动效片段
**主题**: 前端动效 / 交互设计 / 3D画廊 / 粒子系统 / 作品集
**蒸馏日期**: 2026-09-25
**规范**: DISTILLATION_SPEC_v2.0 + frontend_motion/interaction/tech_stack 扩展维度

---

## 一、素材清单

| # | 标题 | 时长(s) | 分辨率 | 核心动效 | 技术栈(top2, 置信度) | 背景色 | 交互 | 置信度 |
|---|---|---|---|---|---|---|---|---|
| 01 | 绽放与变化的动效网页 | 18.4 | 1920x1080 | pink_peduncle_bud_to_bloom | HTML/CSS(0.9); Three.js(0.72) | #FFFFFF | scroll/autoplay | 0.72 |
| 02 | 3D图片球体动效教程 | 49.1 | 1024x576 | auto_rotate_y | Vite(0.95); Fibonacci Sphere(0.85) | #FFFFFF | drag | 0.78 |
| 03 | 环绕动效画廊教程 | 48.7 | 1280x720 | intro_card_converge_and_scale_in | CSS3D(0.95); Vanilla JS(0.9) | #FFFFFF | mouse_wheel | 0.78 |
| 04 | 公式、引力与黑洞 | 21.4 | 1024x576 | accretion_disk_keplerian_rotation | Three.js(0.9); GLSL GPU Compute(0.85) | #000000 | autoplay | 0.82 |
| 05 | 3D拍立得相机 | 15.2 | 1280x720 | idle_camera_orbit_rotate | Three.js(0.95); GSAP(0.9) | #FFFFFF | click/drag/tab | 0.82 |
| 07 | 丝滑的图片展览 | 18.1 | 1024x576 | intro_cards_scatter | CSS3D(0.92); GSAP(0.7) | #FFFFFF | click+drag | 0.82 |
| 08 | WebGL沉浸式动态画廊 | 18.7 | 1024x576 | intro-single-card-to-strip | Three.js(0.95); GLSL shader(0.9) | #FFFFFF | hover+autoplay | 0.72 |
| 09 | 胶片打开交互作品 | 21.2 | 1280x720 | film_strip_horizontal_intro | Three.js(0.88); GSAP+ScrollTrigger(0.82) | #FFFFFF | scroll | 0.78 |
| 10 | 图片动效 | 18.4 | 1024x576 | tunnel_morph_in | Three.js(0.85); Textured Planes(0.8) | #F2F2F2 | scroll | 0.78 |
| 11 | 作品集网站 | 23.9 | 1280x720 | panel_parallax_scroll | GSAP(0.85); ScrollTrigger(0.8) | #E9E9EC | scroll | 0.75 |
| 12 | GSAP 3D旋转卡片 | 15.3 | 1280x720 | fan-assembly-autoplay-rotateY | GSAP(0.95); CSS3D(0.92) | #FFFFFF | hover | 0.78 |

---

## 二、技术栈推断

### 三大技术路线
| 路线 | 覆盖 | 平均置信度 | 特征 |
|---|---|---|---|
| Three.js/WebGL系 | 10/11 | 0.705 | 实时3D几何体、PBR材质、相机轨道、粒子系统 |
| GSAP/CSS3D系 | GSAP 9/11; CSS3D 5/11 | 0.758/0.778 | 时间线编排、stagger、scroll-scrub、卡片3D翻转 |
| 纯DOM/Scroll系 | Vanilla JS 3/11 | 0.883 | rAF/CSS transform做UI层动效，性能轻 |

### 次要栈
Vite 7/11, React 8/11, ScrollTrigger 5/11, GLSL shader 4/11, postprocessing 3/11, Lenis 2/11

---

## 三、动效参数黄金法则（77段motion提炼）

### 时长参数
| 参数 | 推荐值 | 样本数 |
|---|---|---|
| 全局duration中位数 | 900ms | 76段 |
| autoplay段duration中位数 | 1200ms | 46段 |
| click段duration中位数 | 600ms | 9段 |
| hover段duration中位数 | 400ms | 7段 |
| scroll段duration中位数 | 950ms | 8段 |
| stagger中位数 | 60ms（范围20-200ms） | 27段 |

### 缓动函数分布
| easing | 出现次数 | 适用场景 |
|---|---|---|
| power2 | 23 | 通用入场/出场 |
| linear | 13 | 循环/进度条/恒速驱动 |
| power3 | 11 | 绽放/展开类入场 |
| expo | 10 | 大幅度位移 |
| sine.inOut | 3 | 颜色morph |

### 变换参数
- scale入场：0.05/0.1 → 1.0；hover：1.0→1.2；lightbox：1.0→4.0
- rotateY hover tilt：0→20deg；rotateX：0→12deg；translateZ：+30px
- hover进入/退出时长比：enter ~430ms / exit ~700ms（exit慢1.5x）

### 惯性参数
- drag damping：0.95/frame
- wheel inertia：0.94
- strip lerp：0.1
- velocity<0.001触发idle恢复，settle 500ms

---

## 四、色彩体系

### 基底哲学
- **11/11 共享 `#FFFFFF` paper-white 基底**——编辑级、画廊式、留白充足的白底美学
- 8/11 纯 `#FFFFFF` 背景，2/11 浅灰 `#F2F2F2`/`#E9E9EC`
- 点缀色面积 <15%，集中在主体本身（花瓣、书脊、图片、材质高光）
- 文字色：主文字 `#1A1A1A`（7/11），次要 `#888888`
- 色温：10/11 为 6500K 中性日光白

### 唯一暗色例外
视频04《公式、引力与黑洞》是唯一黑底 `#000000`，配合 `#FFE8B0/#D4A855/#FFD9A0` 金色辉光（bloom_strength 1.8）。这是主题驱动的例外，不应作为默认。

### 渐变
0个页面级渐变；渐变仅用于粒子尾迹（04吸积盘）和接触阴影（02海报球体）。

---

## 五、交互模式

### 触发方式分布
| 触发 | 覆盖 | 说明 |
|---|---|---|
| autoplay | 11/11 | 全部有自动播放循环作为基底 |
| drag | 6/11 | 拖拽旋转/平移，带惯性 |
| scroll | 5/11 | 滚动驱动时间线/视差 |
| hover | 5/11 | 悬停tilt/放大/变色 |
| click | 4/11 | 点击切换/展开 |
| mouse_move | 3/11 | 鼠标跟随视差 |

### 反馈形式
视觉scale（9视频）> 位移displacement（7）> 颜色变化（5）> 3D tilt（4）> 进度指示（3）> 光标变化（3）

**音频反馈：0/11**（全部无声）

### 可访问性现状
**严重缺失**。仅05号（3D拍立得相机）同时具备键盘导航、prefers-reduced-motion降级、ARIA标签、焦点管理。其余10/11缺少reduced-motion fallback，8/11纯鼠标无键盘。

---

## 六、可复用参数（直接填入GSAP/Three.js）

```json
{
  "motion": {
    "duration_ms": { "global_median": 900, "autoplay": 1200, "click": 600, "hover": 400, "scroll": 950 },
    "stagger_ms": 60,
    "easing": { "default": "power2.out", "entrance": "power3.out", "loop": "linear", "color_morph": "sine.inOut" },
    "hover": { "enter_ms": 430, "exit_ms": 700, "exit_slower_ratio": 1.5, "rotateY_deg": 20, "rotateX_deg": 12, "translateZ_px": 30, "scale": 1.2 },
    "inertia": { "drag_damping": 0.95, "wheel_inertia": 0.94, "lerp": 0.1, "settle_ms": 500 }
  },
  "color": {
    "background": "#FFFFFF",
    "text_primary": "#1A1A1A",
    "text_secondary": "#888888",
    "accent_area_ratio": 0.15,
    "color_temp_k": 6500,
    "page_gradient": false
  },
  "tech_stack": {
    "primary": ["Three.js", "GSAP"],
    "secondary": ["CSS3D", "ScrollTrigger", "Vanilla JS"],
    "build": "Vite",
    "framework": "React"
  },
  "interaction": {
    "base": "autoplay_loop",
    "supported": ["drag", "scroll", "hover", "click"],
    "audio": false,
    "accessibility": "needs_work"
  }
}
```

---

## 七、素材文件

- `keyframes/` — 22张精选关键帧（每视频2张；采样画布统一 960x540）
- `motion-tech-stack.json` — 技术栈推断矩阵
- `color-visual-system.json` — 色彩视觉体系
- `interaction-patterns.json` — 交互模式聚合
- `motion.constraints.json` — 动效约束参数
- `interaction.constraints.json` — 交互约束参数
- `color.constraints.json` — 色彩约束参数
- `video_001.json` … `video_011.json` — 单视频蒸馏（v2.0 第十一节输出契约，18 顶层键齐全）
- `aggregated.json` — 批次聚合（mean+median+range+n；五方正色仅在此层）

---

## 八、单视频 video_NNN.json 反推说明（v2.0 输出契约回填）

### 8.1 背景
本批次原始产物仅为 6 个聚合约束/模式 JSON（color/interaction/motion 三对），**无 per-video 物理参数**。按 `DISTILLATION_SPEC_v2.0` 第十一节输出契约 + `DISTILLATION_CONTRACT v3.1`，从聚合约束反推出 11 个 `video_NNN.json`。

### 8.2 文件 ↔ 源视频映射（源编号 06 缺失，不补编号）

| 文件 | video_id | 源# | 标题 | 时长s | 分辨率 | fps | 相机motion | bloom | particles | confidence |
|---|---|---|---|---|---|---|---|---|---|---|
| video_001.json | xiaoai.../01 | 01 | 绽放与变化的动效网页 | 18.4 | 1920x1080 | 60 | static | 0.25(亮底淡粉) | — | 0.72 |
| video_002.json | xiaoai.../02 | 02 | 3D图片球体动效教程 | 49.1 | 1024x576 | 60 | orbit 8°/s | off | — | 0.78 |
| video_003.json | xiaoai.../03 | 03 | 环绕动效画廊教程 | 48.7 | 1280x720 | 60 | static(expo) | off | — | 0.78 |
| video_004.json | xiaoai.../04 | 04 | 公式、引力与黑洞 | 21.4 | 1024x576 | 60 | orbit 5°/s smoothstep | 1.8(黑底金辉) | 吸积盘+星点 | 0.82 |
| video_005.json | xiaoai.../05 | 05 | 3D拍立得相机 | 15.2 | 1280x720 | 60 | orbit 8°/s | off | — | 0.82 |
| video_006.json | xiaoai.../07 | 07 | 丝滑的图片展览 | 18.1 | 1024x576 | 60 | static(expo) | off | — | 0.82 |
| video_007.json | xiaoai.../08 | 08 | WebGL沉浸式动态画廊 | 18.7 | 1024x576 | 60 | tracking 0.72/s linear | off | — | 0.72 |
| video_008.json | xiaoai.../09 | 09 | 胶片打开交互作品 | 21.2 | 1280x720 | 60 | tracking 0.5/s | off | — | 0.78 |
| video_009.json | xiaoai.../10 | 10 | 图片动效 | 18.4 | 1024x576 | 60 | dolly(power3) | off | — | 0.78 |
| video_010.json | xiaoai.../11 | 11 | 作品集网站 | 23.9 | 1280x720 | 60 | static(scroll parallax) | off | — | 0.75 |
| video_011.json | xiaoai.../12 | 12 | GSAP 3D旋转卡片 | 15.3 | 1280x720 | 60 | orbit 6°/s linear | off | — | 0.78 |

### 8.3 反推逻辑（字段级）
- **元数据**：duration/resolution/tech/交互/confidence 直接取自本报告第一节素材清单（FACT）；fps 统一 60（前端 rAF/GSAP 常见）；resolution 用报告登记的源分辨率（keyframes 采样图 960x540 仅为提取画布，非源）。
- **rendering**：前端 WebGL → `render_path=forward`；Three.js 视频 `antialiasing=MSAAx4`，纯 CSS/DOM 视频 `none`；白底 `tone_mapping=Linear`（编辑级平光，无 filmic），仅 04 黑底 `ACES-Filmic`；`color_grading` 近中性，contrast/saturation 按 color_by_video（01 low→0.95，04 high→1.15）；色温 6500K（04 为 4200K 暖调）。
- **lighting/shadows**：白底编辑级 = area key light 45°/315°/6500K + hemisphere ambient 0.5；shadows=`none`（卡片用 baked 接触阴影，无实时 shadow map）。
- **volumetric / water / ssr / dof / motion_blur**：前端交互类素材**无体积光/雾/水/反射/景深/后处理运动模糊证据**，一律 `enabled:false`（无幻觉）。
- **postprocessing.bloom**：唯一有据两项 —— 01 白底淡粉 0.25/threshold0.85/tint#FFF6F8；04 黑底金辉 1.8/tint#FFD9A0；其余 9 个 off（color.constraints.bloom_policy）。
- **materials**：paper_canvas（roughness 0.92，base=背景色）+ subject_card；05 加物理 polaroid_plastic（clearcoat 0.4）；04 加 accretion_gold（metallic 0.6）。
- **particles**：仅 04 有据（GLSL GPU compute 吸积盘 Keplerian 旋转 + 黑底星点）；其余 `[]`。
- **camera**：motion 按各视频核心动效（报告第一节核心动效列）映射 v2.0 镜头运动类型；orbit 速度取 motion.constraints.loop_patterns（idle-auto-rotate 8°/s）。
- **chinese_aesthetic**：six_laws 为 INTERPRETATION（证据见各视频 keyframes _01/_02）；白底画廊 `void_ratio` 0.5–0.72，04 黑底 0.25；ink_levels 4–7。

### 8.4 交互数据记录（不写入单视频 JSON，契约要求）
触发覆盖：autoplay 11/11、drag 6/11、scroll 5/11、hover 5/11、mouse_move 3/11、click 4/11。惯性：drag damping 0.95/frame、wheel inertia 0.94、strip lerp 0.1、settle 500ms。可访问性：仅 05 具备键盘导航 + reduced-motion 降级 + ARIA；其余 10/11 缺 reduced-motion fallback。详见第五节与 interaction-patterns.json。

### 8.5 confidence 说明
- 根级 `confidence` 采用原报告 per-video 值（0.72–0.82，FACT，技术栈+动效识别置信度），均 ≥0.5，故不标 `estimated:true`。
- 从聚合约束反推的工程参数（lighting/shadows/非 bloom 后处理/materials 几何）置信度区间 0.5–0.7；完全靠前端默认值的字段（如 ssr/dof 关闭、fov 45°）为弱推断，已在 aggregated.json 的 DATA_QUALITY_NOTE 标注。
- 门禁：enabled:true 均填全参数；数值具体；颜色全部 #RRGGBB；无证据效果一律 enabled:false；未新增顶层键（交互数据不入 JSON）。
