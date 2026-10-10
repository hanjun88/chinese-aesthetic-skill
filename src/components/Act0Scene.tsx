import React, { useEffect, useRef, useState } from 'react';
import { createScene } from './act0/createScene';

/** ACT0 场景：画布铺满，不叠卡片/进度条/HUD；仅有一行提示语（门轻震后短暂出现，≤1% 画面）。 */
export default function Act0Scene() {
  const wrap = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const [err, setErr] = useState('');
  const [hint, setHint] = useState<string | null>(null);

  useEffect(() => {
    let s: ReturnType<typeof createScene>;
    const canvas = cv.current!;
    try { s = createScene(canvas, undefined, { onHint: setHint, onState: (st) => wrap.current?.setAttribute('data-act0-state', st) }); } catch (e: any) { setErr(e.message); return; }
    const ro = new ResizeObserver(([e]) => s.resize(e.contentRect.width, e.contentRect.height));
    ro.observe(wrap.current!);
    // 离屏/后台标签页暂停渲染，省电
    const io = new IntersectionObserver(([e]) => (e.isIntersecting && !document.hidden ? s.start() : s.stop()));
    io.observe(wrap.current!);
    const vis = () => (document.hidden ? s.stop() : s.start());
    document.addEventListener('visibilitychange', vis);
    const lost = (e: Event) => { e.preventDefault(); setErr('WebGL 上下文丢失'); };
    canvas.addEventListener('webglcontextlost', lost);
    if (location.search.includes('act0debug')) (window as any).__act0 = s; // 验证脚本入口（浏览器截图/断言）
    return () => { ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', vis); canvas.removeEventListener('webglcontextlost', lost); s.dispose(); delete (window as any).__act0; };
  }, []);

  if (err) return <div className="p-6 text-xs text-amber-400">3D 场景不可用：{err}。需要 WebGL2；回退静帧资产尚未制作（docs/act0/05 §4）。</div>;
  return (
    <div ref={wrap} className="relative w-full aspect-[9/16] md:aspect-video max-h-[82vh] overflow-hidden bg-black">
      <canvas ref={cv} tabIndex={0} className="w-full h-full block outline-none" aria-label="ACT0 云海单门：滚轮或上下滑动下潜，点击石面生长，拖拽门扇旋转" />
      {hint && <div className="pointer-events-none absolute bottom-[6%] left-1/2 -translate-x-1/2 text-[13px] tracking-[0.4em] text-[#E8DDC8]/80" aria-live="polite">{hint}</div>}
    </div>
  );
}
