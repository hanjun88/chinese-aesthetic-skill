# 07 · ACT0 实现与验证记录

实现：`src/components/act0/`（math / fsm / interactions / textures / gate / atmosphere / createScene）。验证：`node scripts/act0-verify.mjs <url> <outDir>`（Playwright Chromium + SwiftShader，真实指针/滚轮事件，确定性时钟）；节点测试 `npm run test:act0`。

## 结果（桌面 1440 / 手机 390，截图与 results.json 见 PR 描述）
- PASS：G1–G5、G8、G9（桌面）、门楼占高、受光边左右亮度比（实测约 1.5，要求 ≥1.25）、云扰动位移 >0.3 m 且回落、生长、门板拖拽 ±45° 夹紧、Dolly Zoom（d·tan(fov/2) 常数、fov 30→48）、穿门（相机越过门、曝光 1→6、终帧 ≈ #EFE6D2、`act0:complete` 仅一次）、苔藓重载无动画。
- NOT_MEASURABLE：手机 G9（竖屏下门楼占满宽度，遮住地平线上方整幅，无法取条带）。
- NOT_TESTED：真机 GPU 帧率与自适应降级（SwiftShader 帧率不代表真机）、WebGL 丢失后的兜底素材、真实材质摄影、五层降级美术。

## 与规格的偏差
1. 太阳方向取侧逆光（02 §2），不取 04 的 −35°（与「略逆光」自相矛盾）；门楼正立面的受光梯度由左前方一盏聚光（云海反照）给出。
2. 拖拽斜率：04 §3「>40° 斜率 0.25」与 06 §2「+90 px→+45°」矛盾，取验收口径（纯夹紧）。
3. 云台只铺到踏跺前约 3 m（z∈[−14, 7]）：03 §2.5 的下潜终点 (0,−12,38) 仰视门楼，更大的台面会挡住门；生长落点相应限制在台基前两侧石面与踏跺前。
4. 竖屏 G8 改量台下整幅云带（门楼占满宽度，台侧没有云区）。
5. 材质全部为程序化 PBR（`textures.ts`），**真实材质摄影待补采**；云边抖动用随机哈希 + 9 点平滑，不再有网点。
