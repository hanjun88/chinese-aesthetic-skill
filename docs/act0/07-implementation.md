# 07 · ACT0 实现与验证记录

实现：`src/components/act0/`（math / fsm / interactions / textures / gate / atmosphere / createScene）。验证：`node scripts/act0-verify.mjs <url> <outDir>`（Playwright Chromium + SwiftShader，真实指针/滚轮事件，确定性时钟）；节点测试 `npm run test:act0`。

## 结果（桌面 1440 / 手机 390，截图与 results.json 见 PR 描述）
- PASS：G1–G4、门楼占高、云扰动位移 >0.3 m 且回落、生长、门板拖拽 ±45° 夹紧、Dolly Zoom（d·tan(fov/2) 常数、fov 30→48）、穿门（相机越过门、曝光 1→6、终帧 ≈ #EFE6D2、`act0:complete` 仅一次）、苔藓重载无动画。
- FAIL（如实保留，未放宽阈值）：
  - G9 地平线 5 条带单调（桌面/手机）：近地平线一带仍略暗于其上一带。
  - 受光边左右亮度比 ≥1.25（桌面/手机）：实测约 1.15。
  - G8 云区亮度方差（仅手机）：竖屏下门楼占满宽度，量测的两侧云区为空，属量测框与竖屏构图不匹配。
- NOT_TESTED：真机 GPU 帧率与自适应降级（SwiftShader 帧率不代表真机）、WebGL 丢失后的兜底素材、真实材质摄影、五层降级美术。

## 与规格的偏差
1. 太阳方向取侧逆光（02 §2），不取 04 的 −35°（与「略逆光」自相矛盾）。
2. 拖拽斜率：04 §3「>40° 斜率 0.25」与 06 §2「+90 px→+45°」矛盾，取验收口径（纯夹紧）。
3. 材质全部为程序化 PBR（`textures.ts`），**真实材质摄影待补采**。
