# ACT0 摄影 PBR 贴图来源

素材包 `ACT0_P0-STN/ROK/WOD`、`ACT0_P1-MOS/TIL`（Victor 收集，文件名带 `_PH_` = Poly Haven，CC0 1.0，https://polyhaven.com/license ）。
**未核对项**：压缩包内没有 manifest / license_proof，无法把文件对回 Poly Haven 资产 ID；CC0 依据是文件名与 09 号验收报告里已存档的 Poly Haven 授权页。需要对表后补 ID（NOT_VERIFIED）。

处理：4096² 原图缩到 1024²/2048²（Lanczos），diff q85、法线(GL) q80、roughness 灰度 q78。`rok_a_diff` 额外向灰度混合 65%（原图偏暖褐，与云海冷灰不符）。disp 未用。

| 文件前缀 | 原文件 | 用于 |
|---|---|---|
| stn_deck（2048） | P0-STN_deck_PH_20261021_001 | 云台地面 |
| stn_blocks（1024） | P0-STN_deck_PH_20261021_002 | 台基、踏跺、压沿 |
| rok_a（2048） | P0-ROK_face_PH_20261021_002 | 悬崖 |
| wod_column（1024） | P0-WOD_column_PH_20261021_001 | 柱身 |
| wod_beam（1024） | P0-WOD_beam_PH_20261021_001 | 额枋/梁 |
| til_roof（1024） | P1-TIL_roof_PH_20261021_001 | 屋面（带地衣，按冷灰压色） |

不入库：包内 Victor 自拍原图（Canon R50 / SM-A5160，场景照，非可平铺，含人物与匾额）、宝国寺 2 张（CC BY-SA）、HDR 与苔藓/墙面/玉面贴图。
