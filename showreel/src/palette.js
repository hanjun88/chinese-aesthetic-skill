// Palette tokens. Every pixel of the reel is a blend of these seven colours:
// the scene shader only writes *amounts* (ink, gold, mist, seal) and the post
// pass maps them onto the palette, so nothing off-system can leak in.
//
// 五方正色 base + 君臣佐使 hierarchy (guidelines/color.md):
//   君 ink / paper   — the field (≥ 70 %)
//   臣 moon / mist   — line, cloud, type
//   佐 gold          — light only, ≤ 5 % (cap 18 %)
//   使 seal          — one vermilion point, ≤ 2 % (principle C1 冷场暖点)

export const PALETTE = {
  ink: { hex: '#10121A', name: '玄墨', role: '君 · dark field' },
  inkSoft: { hex: '#1A1A2E', name: '墨黑', role: 'ink on paper' },
  paper: { hex: '#E8E4D9', name: '月白', role: '君 · paper field' },
  moon: { hex: '#EFE7D6', name: '缟白', role: '臣 · line / type on ink' },
  mist: { hex: '#2C3E50', name: '黛青', role: '臣 · atmosphere on ink' },
  gold: { hex: '#D4AF37', name: '暖金', role: '佐 · light only' },
  seal: { hex: '#B71C1C', name: '朱砂', role: '使 · the single seal' },
};

export const hexToRgb01 = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
