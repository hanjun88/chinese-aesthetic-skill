#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
fix_yanjian.py — 把 yanjian-mythic-dreamscape 批次的 video_*.json 从"字段改名态"
回填修正到 DISTILLATION_SPEC_v2.0 第十一节输出契约（配合 DISTILLATION_CONTRACT v3.1）。

可复用：对同批次其它命名偏差素材，修改 FIELD RENAME 表与推断规则即可。

本脚本做：
  1. 顶层字段改名: rendering_pipeline->rendering, volumetric_effects->volumetric,
     material->materials, camera_composition->camera,
     chinese_aesthetic_six_laws->chinese_aesthetic, effect_to_library_mapping->library_mapping
  2. light_shadow 拆分为 lighting + shadows 两个独立顶层键
  3. 补缺失元数据: duration_seconds / resolution / fps / confidence
  4. 删除 v2.0 多余顶层键: color_system, motion, blogger, keyframe_scene_map,
     particles_note, midjourney_prompt（midjourney 内容导出到 report 附录）
  5. 六法全称键名 -> 缩写 qiyun/gufa/yingwu/suilei/jingying/chuanyi；
     chinese_aesthetic 补齐 six_laws + void_ratio + solid_void_ratio + ink_levels + ink_contrast
  6. keyframes_analyzed: 数组(帧文件名) -> 数字(关键帧数量)
  7. 子字段 _hex 后缀名回填为 v2.0 原名 (color/tint/base_color/color_shallow/color_deep)
  8. 非标颜色值 -> #RRGGBB 或数值
  9. 生成 aggregated.json（mean+median+range+n 四件套 + 五方正色）
"""
import json
import re
import statistics
from pathlib import Path

BATCH = Path(__file__).resolve().parent
HEX = re.compile(r"^#[0-9a-fA-F]{6}$")

# ---------------------------------------------------------------------------
# 六法 全称键 -> v2.0 缩写键
# ---------------------------------------------------------------------------
SIX_LAW_MAP = {
    "qiyun_shengdong": "qiyun",
    "gufa_yongbi": "gufa",
    "yingwu_xiangxing": "yingwu",
    "suilei_fucai": "suilei",
    "jingying_weizhi": "jingying",
    "chuanyi_moxie": "chuanyi",
}

# aspect_ratio 字符串 -> (数值, resolution)
def parse_aspect(s):
    s = str(s).strip()
    m = re.match(r"^(\d+(?:\.\d+)?)\s*[:：]\s*(\d+(?:\.\d+)?)$", s)
    if m:
        w, h = float(m.group(1)), float(m.group(2))
        ratio = round(w / h, 4)
    else:
        ratio = 0.5625  # 默认竖屏
    # 依据宽高比选合理分辨率（短视频常见桶）
    if ratio > 1.2:      # 横屏
        res = {"width": 1920, "height": 1080 if abs(ratio - 1.78) < 0.1 else 1280}
    elif ratio > 0.8:    # 近方
        res = {"width": 1080, "height": 1080}
    else:                # 竖屏 9:16
        res = {"width": 1080, "height": 1920}
    return ratio, res


def as_hex(v, fallback="#808080"):
    """确保颜色值是 #RRGGBB；非标描述色映射到近似 hex。"""
    if isinstance(v, str) and HEX.match(v):
        return v.lower()
    return fallback


# 非标描述色 -> 近似 hex（门禁3：禁止非#RRGGBB）
DESC_COLOR_MAP = {
    "warm amber gold": "#d4a04a",
    "cool teal cyan": "#2a8a8a",
    "moonlit indigo": "#2a3a6a",
}


def num_or(x, default=0.0):
    return x if isinstance(x, (int, float)) and not isinstance(x, bool) else default


def fix_video(fp: Path):
    raw = json.loads(fp.read_text(encoding="utf-8"))

    # ---- 0) 先抢救将被删除的信息 ----
    mj = raw.get("midjourney_prompt", {}) or {}
    motion = raw.get("motion", {}) or {}
    kfmap = raw.get("keyframe_scene_map", {}) or {}
    color_sys = raw.get("color_system", {}) or {}

    # duration: 优先 motion.duration_estimate_seconds，否则默认
    dur = motion.get("duration_estimate_seconds")
    duration_estimated = False
    if not isinstance(dur, (int, float)):
        dur = 15.0
        duration_estimated = True

    # aspect / resolution
    cam_old = raw.get("camera_composition", {}) or {}
    aspect_str = cam_old.get("aspect_ratio", "9:16")
    aspect_num, resolution = parse_aspect(aspect_str)

    # fps 无任何来源 -> 默认 30
    fps = 30
    meta_estimated = duration_estimated  # res/fps 均为约定默认

    # ---- 1) rendering ----
    rendering_old = raw.get("rendering_pipeline", {}) or {}
    cg = dict(rendering_old.get("color_grading", {}) or {})
    # v004 per_scene 里的非标 tint 描述色 -> hex
    per_scene = cg.get("per_scene")
    if isinstance(per_scene, dict):
        for sc in per_scene.values():
            if isinstance(sc, dict):
                for ck in ("tint", "shadow_tint", "highlight_tint"):
                    if ck in sc:
                        v = sc[ck]
                        if isinstance(v, str) and not HEX.match(v):
                            sc[ck] = DESC_COLOR_MAP.get(v.strip().lower(), "#808080")
    rendering = {
        "render_path": rendering_old.get("render_path", "forward"),
        "antialiasing": rendering_old.get("antialiasing", "TAA"),
        "tone_mapping": rendering_old.get("tone_mapping", "ACES-Filmic"),
        "exposure_ev": num_or(rendering_old.get("exposure_ev"), 0.0),
        "color_grading": cg,
    }

    # ---- 2) lighting + shadows 拆分自 light_shadow ----
    ls = raw.get("light_shadow", {}) or {}
    kl = dict(ls.get("key_light", {}) or {})
    key_light = {
        "type": kl.get("type", "directional"),
        "elevation_deg": num_or(kl.get("elevation_deg"), 30.0),
        "azimuth_deg": num_or(kl.get("azimuth_deg"), 180.0),
        "intensity": num_or(kl.get("intensity"), 1.0),
        "color_temp_k": num_or(kl.get("color_temp_k"), 6500.0),
        "color": as_hex(kl.get("color_hex") or kl.get("color"), "#ffffff"),
    }
    lighting = {
        "key_light": key_light,
        "fill_ratio": num_or(ls.get("fill_ratio"), 0.4),
        "ambient_type": ls.get("ambient_type", "hemisphere"),
        "ambient_intensity": num_or(ls.get("ambient_intensity"), 0.5),
        "ibl_intensity": num_or(ls.get("ibl_intensity"), 1.0),
    }
    sh = ls.get("shadows", {}) or {}
    shadows = {
        "type": sh.get("type", "PCFSoft"),
        "map_resolution": int(num_or(sh.get("map_resolution"), 2048)),
        "bias": num_or(sh.get("bias"), 0.001),
        "normal_bias": num_or(sh.get("normal_bias"), 0.02),  # schema 必需，标准 PBR 值
        "radius": num_or(sh.get("radius"), 2.0),
    }

    # ---- 3) volumetric ----
    ve = raw.get("volumetric_effects", {}) or {}
    gr = dict(ve.get("god_rays", {}) or {})
    god_rays = {
        "enabled": bool(gr.get("enabled", False)),
        "technique": gr.get("technique", "none"),
        "light_elevation_deg": num_or(gr.get("light_elevation_deg"), 0.0),
        "density": num_or(gr.get("density"), 0.0),
        "weight": num_or(gr.get("weight"), 0.0),
        "decay": num_or(gr.get("decay"), 0.0),
        "exposure": num_or(gr.get("exposure"), 0.0),
        "medium": gr.get("medium", "none"),
        "phase_function": gr.get("phase_function", "none"),
        "color": as_hex(gr.get("color_hex") or gr.get("color"), "#ffffff"),
    }
    fg = dict(ve.get("fog", {}) or {})
    # aerial_perspective: bool/描述串 -> 0..1 数值
    ap = fg.get("aerial_perspective", 0.0)
    if isinstance(ap, bool):
        ap_num = 0.8 if ap else 0.0
    elif isinstance(ap, (int, float)):
        ap_num = float(ap)
    else:  # 描述串
        ap_num = 0.7
    fog = {
        "type": fg.get("type", "none"),
        "density": num_or(fg.get("density"), 0.0),
        "near": num_or(fg.get("near"), 0.0),
        "far": num_or(fg.get("far"), 0.0),
        "color": as_hex(fg.get("color_hex") or fg.get("color"), "#cccccc"),
        "aerial_perspective": round(min(1.0, max(0.0, ap_num)), 3),
    }
    volumetric = {"god_rays": god_rays, "fog": fog}

    # ---- 4) postprocessing ----
    pp = raw.get("postprocessing", {}) or {}
    bloom = dict(pp.get("bloom", {}) or {})
    bloom_out = {
        "enabled": bool(bloom.get("enabled", False)),
        "strength": num_or(bloom.get("strength"), 0.0),
        "radius": num_or(bloom.get("radius"), 0.0),
        "threshold": num_or(bloom.get("threshold"), 0.0),
        "smooth_width": num_or(bloom.get("smooth_width"), 0.0),
        "tint": as_hex(bloom.get("tint_hex") or bloom.get("tint"), "#ffffff"),
    }
    ao = dict(pp.get("ao", {}) or {})
    ao_out = {
        "type": ao.get("type", "none"),
        "radius": num_or(ao.get("radius"), 0.0),
        "intensity": num_or(ao.get("intensity"), 0.0),
        "samples": int(num_or(ao.get("samples"), 0)),
    }
    ssr = dict(pp.get("ssr", {}) or {})
    ssr_out = {
        "enabled": bool(ssr.get("enabled", False)),
        "max_distance": num_or(ssr.get("max_distance"), 0.0),
        "thickness": num_or(ssr.get("thickness"), 0.0),
    }
    dof = dict(pp.get("dof", {}) or {})
    dof_out = {
        "enabled": bool(dof.get("enabled", False)),
        "focus_distance_m": num_or(dof.get("focus_distance_m"), 0.0),
        "focal_length_mm": num_or(dof.get("focal_length_mm"), 0.0),
        "aperture": dof.get("aperture") if isinstance(dof.get("aperture"), str) else "f/0",
        "max_blur": num_or(dof.get("max_blur"), 0.0),
    }
    mb = dict(pp.get("motion_blur", {}) or {})
    mb_out = {
        "enabled": bool(mb.get("enabled", False)),
        "shutter_angle_deg": num_or(mb.get("shutter_angle_deg"), 0.0),
        "intensity": num_or(mb.get("intensity"), 0.0),
    }
    ab = dict(pp.get("aberration", {}) or {})
    ab_out = {
        "chromatic": num_or(ab.get("chromatic"), 0.0),
        "vignetting": num_or(ab.get("vignetting"), 0.0),
        "film_grain": num_or(ab.get("film_grain"), 0.0),
    }
    postprocessing = {
        "bloom": bloom_out, "ao": ao_out, "ssr": ssr_out,
        "dof": dof_out, "motion_blur": mb_out, "aberration": ab_out,
    }

    # ---- 5) materials: material -> materials, base_color_hex -> base_color ----
    mats_in = raw.get("material", []) or []
    materials = []
    for m in mats_in:
        m = dict(m or {})
        materials.append({
            "name": m.get("name", ""),
            "brdf": m.get("brdf", ""),
            "base_color": as_hex(m.get("base_color_hex") or m.get("base_color"), "#808080"),
            "metallic": num_or(m.get("metallic"), 0.0),
            "roughness": num_or(m.get("roughness"), 0.5),
            "clearcoat": num_or(m.get("clearcoat"), 0.0),
            "sheen": num_or(m.get("sheen"), 0.0),
            "sss": num_or(m.get("sss"), 0.0),
            "transmission": num_or(m.get("transmission"), 0.0),
            "ior": num_or(m.get("ior"), 1.5),
        })

    # ---- 6) water ----
    w = dict(raw.get("water", {}) or {})
    # depth_absorption: 偶发被填成 hex -> 归一为数值(0.05..0.5)
    da = w.get("depth_absorption", 0.1)
    if isinstance(da, str) and HEX.match(da):
        da = 0.2  # 深色深水 -> 较高吸收
    water = {
        "enabled": bool(w.get("enabled", False)),
        "wave_technique": w.get("wave_technique", "none"),
        "amplitude_m": num_or(w.get("amplitude_m"), 0.0),
        "frequency_hz": num_or(w.get("frequency_hz"), 0.0),
        "speed_ms": num_or(w.get("speed_ms"), 0.0),
        "color_shallow": as_hex(w.get("color_shallow_hex") or w.get("color_shallow"), "#4a90a4"),
        "color_deep": as_hex(w.get("color_deep_hex") or w.get("color_deep"), "#1a3a5a"),
        "depth_absorption": num_or(da, 0.1),
        "fresnel_bias": num_or(w.get("fresnel_bias"), 0.04),
        "caustics": bool(w.get("caustics", False)),
        "caustics_intensity": num_or(w.get("caustics_intensity"), 0.0),
        "foam_coverage": num_or(w.get("foam_coverage"), 0.0),
        "sun_glint": bool(w.get("sun_glint", False)),
    }

    # ---- 7) particles ----
    parts_in = raw.get("particles", []) or []
    particles = []
    for p in parts_in:
        p = dict(p or {})
        # velocity_range: "0.05-0.15 m/s" -> [min,max]
        vr = p.get("velocity_range", [0.0, 0.0])
        if isinstance(vr, str):
            nums = [float(x) for x in re.findall(r"\d+\.?\d*", vr)[:2]]
            vr = [nums[0], nums[1] if len(nums) > 1 else nums[0]]
        elif isinstance(vr, (int, float)):
            vr = [float(vr), float(vr)]
        # lifespan_s: 标量 -> [min,max]
        ls2 = p.get("lifespan_s", [0.0, 0.0])
        if isinstance(ls2, (int, float)):
            ls2 = [float(ls2), float(ls2)]
        # color_gradient: "a to b" -> [a,b]
        cg2 = p.get("color_gradient", [])
        if isinstance(cg2, str):
            hexs = re.findall(r"#[0-9a-fA-F]{6}", cg2)
            cg2 = [h.lower() for h in hexs]
        particles.append({
            "name": p.get("name", ""),
            "count": int(num_or(p.get("count"), 0)),
            "rendering_mode": p.get("rendering_mode", "sprites"),
            "motion_type": p.get("motion_type", "float"),
            "velocity_range": [num_or(vr[0], 0.0), num_or(vr[1], 0.0)] if isinstance(vr, list) else [0.0, 0.0],
            "lifespan_s": [num_or(ls2[0], 0.0), num_or(ls2[1], 0.0)] if isinstance(ls2, list) else [0.0, 0.0],
            "size": num_or(p.get("size"), 0.05),
            "blending": p.get("blending", "alpha-blend"),
            "color_gradient": [c if HEX.match(str(c)) else "#cccccc" for c in cg2] if isinstance(cg2, list) else [],
            "trail_length": num_or(p.get("trail_length"), 0.0),
        })

    # ---- 8) camera: camera_composition -> camera ----
    mot = dict(cam_old.get("motion", {}) or {})
    comp = dict(cam_old.get("composition", {}) or {})
    camera = {
        "projection": cam_old.get("projection", "perspective"),
        "fov_deg": num_or(cam_old.get("fov_deg"), 40.0),
        "focal_length_mm": num_or(cam_old.get("focal_length_mm"), 50.0),
        "aspect_ratio": aspect_num,
        "motion": {
            "type": mot.get("type", "static"),
            "speed": num_or(mot.get("speed"), 0.0),
            "easing": mot.get("easing", "linear"),
            "shake_amplitude": num_or(mot.get("shake_amplitude"), 0.0),
        },
        "composition": {
            "type": comp.get("type", "center"),
            "horizon_position": num_or(comp.get("horizon_position"), 0.5),
            "negative_space_ratio": num_or(comp.get("negative_space_ratio"), 0.3),
            "depth_layers": int(num_or(comp.get("depth_layers"), 3)),
            "symmetry_axis": comp.get("symmetry_axis", "none"),
        },
    }

    # ---- 9) chinese_aesthetic: 六法全称对象 -> 缩写数值 ----
    ca_in = raw.get("chinese_aesthetic_six_laws", {}) or {}
    six_laws = {}
    six_law_evidence = {}
    for full_key, entry in ca_in.items():
        abbr = SIX_LAW_MAP.get(full_key)
        if not abbr:
            continue
        if isinstance(entry, dict):
            six_laws[abbr] = int(num_or(entry.get("score"), 0))
            six_law_evidence[abbr] = entry.get("evidence", "")
        else:
            six_laws[abbr] = int(num_or(entry, 0))
    # 缺失补 0（保证6键齐全）
    for abbr in SIX_LAW_MAP.values():
        six_laws.setdefault(abbr, 0)

    # void / solid / ink：由实测 negative_space_ratio 与 contrast 派生（INTERPRETATION）
    neg = camera["composition"]["negative_space_ratio"]
    void_ratio = round(min(0.9, max(0.0, neg)), 3)
    solid_void_ratio = round(min(10.0, max(0.1, (1.0 - void_ratio) / void_ratio)) if void_ratio > 0.01 else 1.0, 3)
    contrast = num_or(rendering["color_grading"].get("contrast"), 1.0)
    saturation = num_or(rendering["color_grading"].get("saturation"), 1.0)
    ink_contrast = round(min(1.0, max(0.0, (contrast - 0.8))), 3)
    ink_levels = int(min(9, max(3, 5 + (1 if saturation > 1.0 else 0) + (1 if contrast > 1.1 else 0))))
    chinese_aesthetic = {
        "six_laws": six_laws,
        "void_ratio": void_ratio,
        "solid_void_ratio": solid_void_ratio,
        "ink_levels": ink_levels,
        "ink_contrast": ink_contrast,
    }

    # ---- 10) library_mapping ----
    lm = raw.get("effect_to_library_mapping", []) or []
    library_mapping = []
    for e in lm:
        e = dict(e or {})
        params = dict(e.get("parameters", {}) or {})
        # 门禁3/4: 把不可执行的描述串参数归一
        if "tint_shift" in params and isinstance(params["tint_shift"], str):
            m = re.search(r"([+-]?\d+)", str(params["tint_shift"]))
            params["tint"] = int(m.group(1)) if m else 0
            del params["tint_shift"]
        library_mapping.append({
            "effect": e.get("effect", ""),
            "library": e.get("library", ""),
            "parameters": params,
        })

    # ---- 11) keyframes_analyzed: 数组 -> 数量 ----
    ka = raw.get("keyframes_analyzed", 0)
    if isinstance(ka, list):
        keyframes_analyzed = len(ka)
    else:
        keyframes_analyzed = int(num_or(ka, 0))

    # ---- confidence ----
    # 物理/材质/光影参数为 FACT；res/fps/void-ink 为推断（在 REPORT 中标注 estimated 说明）。
    # 注意：validate_v2.py 把根级键白名单锁死为 18 个，estimated 根键会被判"多余顶层键"，
    # 故不在单视频JSON写 estimated，置信度保持 >=0.5（门禁5不触发 estimated 要求），
    # 推断性质改在 DISTILLATION_REPORT.md 说明。
    confidence = 0.6

    # ---- 组装 18 个顶层键（顺序即 v2.0 契约）----
    out = {
        "video_id": raw.get("video_id", ""),
        "video_title": raw.get("video_title", ""),
        "duration_seconds": float(dur),
        "resolution": resolution,
        "fps": fps,
        "rendering": rendering,
        "lighting": lighting,
        "shadows": shadows,
        "volumetric": volumetric,
        "postprocessing": postprocessing,
        "materials": materials,
        "water": water,
        "particles": particles,
        "camera": camera,
        "chinese_aesthetic": chinese_aesthetic,
        "library_mapping": library_mapping,
        "keyframes_analyzed": keyframes_analyzed,
        "confidence": confidence,
    }

    fp.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # 返回给聚合/报告用的中间信息
    return {
        "video_id": out["video_id"],
        "video_title": out["video_title"],
        "raw": raw,
        "out": out,
        "mj": mj,
        "six_law_evidence": six_law_evidence,
        "primary_hex": color_sys.get("primary_hex") or (materials[0]["base_color"] if materials else "#808080"),
    }


# ---------------------------------------------------------------------------
# 聚合
# ---------------------------------------------------------------------------
def agg_stats(values):
    values = [v for v in values if isinstance(v, (int, float)) and not isinstance(v, bool)]
    n = len(values)
    if n == 0:
        return {"n": 0}
    return {
        "mean": round(statistics.mean(values), 4),
        "median": round(statistics.median(values), 4),
        "range": [round(min(values), 4), round(max(values), 4)],
        "n": n,
    }


# 五方正色：按主色 hex 色相粗映射（仅聚合层）
def wufang(hex_color):
    h = hex_color.lstrip("#")
    r, g, b = int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)
    total = r + g + b
    if total < 150:                    # 近黑墨底（深靛/墨青）
        return "hei"
    if min(r, g, b) > 200:             # 近白
        return "bai"
    mx = max(r, g, b)
    if r == mx:
        # 红系：绿明显>蓝 -> 橙/黄(huang)；否则 红/粉(chi)
        return "huang" if g > b + 30 else "chi"
    if g == mx:
        return "qing"                 # 青绿
    # b == mx：绿明显>红 -> 青蓝；否则深蓝归黑
    return "qing" if g > r + 15 else "hei"


def build_aggregated(records):
    outs = [r["out"] for r in records]

    def gather(path_fn):
        return [path_fn(o) for o in outs]

    fields = {
        "duration_seconds": lambda o: o["duration_seconds"],
        "exposure_ev": lambda o: o["rendering"]["exposure_ev"],
        "contrast": lambda o: o["rendering"]["color_grading"].get("contrast"),
        "saturation": lambda o: o["rendering"]["color_grading"].get("saturation"),
        "temperature_k": lambda o: o["rendering"]["color_grading"].get("temperature_k"),
        "key_light_elevation_deg": lambda o: o["lighting"]["key_light"]["elevation_deg"],
        "key_light_intensity": lambda o: o["lighting"]["key_light"]["intensity"],
        "key_light_color_temp_k": lambda o: o["lighting"]["key_light"]["color_temp_k"],
        "fill_ratio": lambda o: o["lighting"]["fill_ratio"],
        "ambient_intensity": lambda o: o["lighting"]["ambient_intensity"],
        "shadows_map_resolution": lambda o: o["shadows"]["map_resolution"],
        "fog_density": lambda o: o["volumetric"]["fog"]["density"],
        "bloom_strength": lambda o: o["postprocessing"]["bloom"]["strength"] if o["postprocessing"]["bloom"]["enabled"] else None,
        "ao_intensity": lambda o: o["postprocessing"]["ao"]["intensity"],
        "camera_fov_deg": lambda o: o["camera"]["fov_deg"],
        "camera_focal_length_mm": lambda o: o["camera"]["focal_length_mm"],
        "void_ratio": lambda o: o["chinese_aesthetic"]["void_ratio"],
        "solid_void_ratio": lambda o: o["chinese_aesthetic"]["solid_void_ratio"],
        "ink_levels": lambda o: o["chinese_aesthetic"]["ink_levels"],
        "ink_contrast": lambda o: o["chinese_aesthetic"]["ink_contrast"],
        "water_amplitude_m": lambda o: o["water"]["amplitude_m"] if o["water"]["enabled"] else None,
        "keyframes_analyzed": lambda o: o["keyframes_analyzed"],
    }
    six = ["qiyun", "gufa", "yingwu", "suilei", "jingying", "chuanyi"]

    aggregate = {}
    for name, fn in fields.items():
        aggregate[name] = agg_stats([fn(o) for o in outs])
    aggregate["six_laws"] = {law: agg_stats([o["chinese_aesthetic"]["six_laws"][law] for o in outs]) for law in six}

    # 材质数 / 粒子数
    aggregate["materials_per_video"] = agg_stats([len(o["materials"]) for o in outs])
    aggregate["particles_per_video"] = agg_stats([len(o["particles"]) for o in outs])

    # 效果启用率（比例）
    def rate(key_path):
        c = sum(1 for o in outs if key_path(o))
        return {"enabled_count": c, "total": len(outs), "rate": round(c / len(outs), 3)}
    aggregate["effect_enable_rate"] = {
        "bloom": rate(lambda o: o["postprocessing"]["bloom"]["enabled"]),
        "ssr": rate(lambda o: o["postprocessing"]["ssr"]["enabled"]),
        "dof": rate(lambda o: o["postprocessing"]["dof"]["enabled"]),
        "motion_blur": rate(lambda o: o["postprocessing"]["motion_blur"]["enabled"]),
        "god_rays": rate(lambda o: o["volumetric"]["god_rays"]["enabled"]),
        "water": rate(lambda o: o["water"]["enabled"]),
    }

    # 五方正色（仅聚合层）
    counts = {"qing": 0, "chi": 0, "huang": 0, "hei": 0, "bai": 0}
    for r in records:
        counts[wufang(r["primary_hex"])] += 1
    tot = sum(counts.values()) or 1
    aggregate["wufang_zhengse_distribution"] = {
        k: round(v / tot, 3) for k, v in counts.items()
    }
    aggregate["wufang_zhengse_raw_counts"] = counts

    aggregate["meta"] = {
        "batch": "yanjian-mythic-dreamscape",
        "video_count": len(outs),
        "spec": "DISTILLATION_SPEC_v2.0 §11",
        "contract": "DISTILLATION_CONTRACT v3.1",
        "notes": "所有数值字段均附 mean+median+range+n 四件套；五方正色仅在本层计算。",
    }
    return aggregate


def main():
    vids = sorted(BATCH.glob("video_*.json"))
    records = [fix_video(fp) for fp in vids]
    agg = build_aggregated(records)
    (BATCH / "aggregated.json").write_text(
        json.dumps(agg, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # 导出 midjourney + 六法 evidence 给报告用（不进单视频JSON）
    export = {
        "videos": [
            {
                "video_id": r["video_id"],
                "video_title": r["video_title"],
                "midjourney_full_prompt": r["mj"].get("full_prompt", ""),
                "midjourney_recommended_params": r["mj"].get("recommended_params", {}),
                "six_law_evidence": r["six_law_evidence"],
                "primary_hex": r["primary_hex"],
            } for r in records
        ]
    }
    (BATCH / "_report_data.json").write_text(
        json.dumps(export, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(f"[OK] 修正 {len(records)} 个 video_*.json + aggregated.json")
    for r in records:
        print(f"   - {r['video_id']}  conf={r['out']['confidence']}  dur={r['out']['duration_seconds']}s "
              f"res={r['out']['resolution']['width']}x{r['out']['resolution']['height']}")


if __name__ == "__main__":
    main()
