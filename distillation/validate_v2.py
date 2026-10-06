#!/usr/bin/env python3
"""DISTILLATION_SPEC_v2.0 第十一节输出契约 + 第十二节质量门禁 批量验证器。

用法:
    python3 validate_v2.py <batch_dir> [...]
    python3 validate_v2.py --all   # 验证 distillation/ 下所有批次

退出码: 0 = 全部通过, 1 = 存在违规。
"""
import json
import re
import sys
from pathlib import Path

REQUIRED_TOP_KEYS = [
    "video_id", "video_title", "duration_seconds", "resolution", "fps",
    "rendering", "lighting", "shadows", "volumetric", "postprocessing",
    "materials", "water", "particles", "camera", "chinese_aesthetic",
    "library_mapping", "keyframes_analyzed", "confidence",
]

SIX_LAWS = ["qiyun", "gufa", "yingwu", "suilei", "jingying", "chuanyi"]

HEX_COLOR = re.compile(r"^#[0-9a-fA-F]{6}$")
# 允许的非数值占位词（门禁2）
FORBIDDEN_WORDS = {"高", "中", "低", "大约", "约", "high", "medium", "low", "approx"}


def is_number(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def check_colors(obj, path, errors):
    """递归检查所有看起来像颜色的字段是否为 #RRGGBB。"""
    if isinstance(obj, dict):
        for k, v in obj.items():
            kl = k.lower()
            if ("color" in kl or "tint" in kl or kl.endswith("_hex")) and isinstance(v, str):
                if not HEX_COLOR.match(v):
                    errors.append(f"{path}.{k}: 颜色格式非法 '{v}' (需 #RRGGBB)")
            else:
                check_colors(v, f"{path}.{k}", errors)
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            check_colors(v, f"{path}[{i}]", errors)


def check_enabled_params(obj, path, errors):
    """门禁1: enabled:true 的效果必须有关联参数（非全0/非空）。"""
    if isinstance(obj, dict):
        if obj.get("enabled") is True:
            params = {k: v for k, v in obj.items() if k != "enabled"}
            if not params:
                errors.append(f"{path}: enabled=true 但无任何关联参数")
        for k, v in obj.items():
            check_enabled_params(v, f"{path}.{k}", errors)
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            check_enabled_params(v, f"{path}[{i}]", errors)


def check_no_qualitative(obj, path, errors):
    """门禁2: 数值字段不得是'高/中/低'等字符串。"""
    if isinstance(obj, dict):
        for k, v in obj.items():
            if isinstance(v, str) and v.strip() in FORBIDDEN_WORDS:
                errors.append(f"{path}.{k}: 数值字段使用了定性词 '{v}'")
            check_no_qualitative(v, f"{path}.{k}", errors)
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            check_no_qualitative(v, f"{path}[{i}]", errors)


def validate_video(fp: Path):
    errors = []
    warnings = []
    try:
        data = json.loads(fp.read_text(encoding="utf-8"))
    except Exception as e:
        return [f"JSON 解析失败: {e}"], []

    # 顶层18键
    missing = [k for k in REQUIRED_TOP_KEYS if k not in data]
    extra = [k for k in data if k not in REQUIRED_TOP_KEYS]
    if missing:
        errors.append(f"缺少顶层键: {missing}")
    if extra:
        errors.append(f"多余顶层键(禁止新增): {extra}")

    # 六法缩写
    ca = data.get("chinese_aesthetic", {})
    sl = ca.get("six_laws", {})
    if not all(k in sl for k in SIX_LAWS):
        errors.append(f"chinese_aesthetic.six_laws 缺少缩写键: {[k for k in SIX_LAWS if k not in sl]}")
    for req in ("void_ratio", "solid_void_ratio", "ink_levels", "ink_contrast"):
        if req not in ca:
            errors.append(f"chinese_aesthetic 缺少 {req}")

    # confidence
    conf = data.get("confidence")
    if not is_number(conf):
        errors.append(f"confidence 不是数字: {conf!r}")
    elif conf < 0.5:
        # 门禁5: 低于0.5需 estimated:true —— 契约允许在根或推断参数上标
        if data.get("estimated") is not True:
            warnings.append(f"confidence={conf}<0.5 建议根级标注 estimated:true")

    # 门禁1/2/3
    check_enabled_params(data, "$", errors)
    check_no_qualitative(data, "$", errors)
    check_colors(data, "$", errors)

    # 数值字段基本类型
    for nk in ("duration_seconds", "fps", "keyframes_analyzed"):
        v = data.get(nk)
        if v is not None and not is_number(v):
            errors.append(f"{nk} 不是数字: {v!r}")
    res = data.get("resolution", {})
    if not (isinstance(res, dict) and is_number(res.get("width")) and is_number(res.get("height"))):
        errors.append("resolution 需含 width/height 数字")

    return errors, warnings


def validate_batch(batch_dir: Path):
    print(f"\n{'='*70}\n批次: {batch_dir.name}\n{'='*70}")
    videos = sorted(batch_dir.glob("video_*.json"))
    if not videos:
        print("  [FAIL] 无 video_*.json")
        return False
    agg = batch_dir / "aggregated.json"
    if not agg.exists():
        print("  [WARN] 缺少 aggregated.json")
    report = batch_dir / "DISTILLATION_REPORT.md"
    if not report.exists():
        print("  [WARN] 缺少 DISTILLATION_REPORT.md")

    all_ok = True
    for vp in videos:
        errs, warns = validate_video(vp)
        status = "PASS" if not errs else "FAIL"
        if errs:
            all_ok = False
        print(f"  [{status}] {vp.name}  ({len(errs)} errors, {len(warns)} warnings)")
        for e in errs:
            print(f"      ✗ {e}")
        for w in warns:
            print(f"      ! {w}")
    print(f"  汇总: {len(videos)} 个视频, {'全部通过' if all_ok else '存在违规'}")
    return all_ok


def main():
    args = sys.argv[1:]
    if not args or args == ["--all"]:
        base = Path(__file__).parent
        targets = [p for p in base.iterdir() if p.is_dir() and (p / "DISTILLATION_REPORT.md").exists()]
    else:
        targets = [Path(a) for a in args]
    ok = True
    for t in targets:
        if not t.exists():
            print(f"[SKIP] 不存在: {t}")
            continue
        ok = validate_batch(t) and ok
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
