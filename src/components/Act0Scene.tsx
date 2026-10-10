import React, { useEffect, useRef, useState } from 'react';
import { createScene } from './act0/createScene';
import type { Sample, ShotName } from './act0/shots';

export default function Act0Scene() {
  const wrap = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const api = useRef<ReturnType<typeof createScene> | null>(null);
  const [err, setErr] = useState('');
  const [hud, setHud] = useState<Sample | null>(null);
  const [verdict, setVerdict] = useState('');

  useEffect(() => {
    let s: ReturnType<typeof createScene>;
    try { s = createScene(cv.current!); } catch (e: any) { setErr(e.message); return; }
    api.current = s;
    const ro = new ResizeObserver(([e]) => s.resize(e.contentRect.width, e.contentRect.height));
    ro.observe(wrap.current!);
    // 离屏/后台标签页暂停渲染，省电
    const io = new IntersectionObserver(([e]) => (e.isIntersecting && !document.hidden ? s.start() : s.stop()));
    io.observe(wrap.current!);
    const vis = () => (document.hidden ? s.stop() : s.start());
    document.addEventListener('visibilitychange', vis);
    const lost = (e: Event) => { e.preventDefault(); setErr('WebGL 上下文丢失'); };
    cv.current!.addEventListener('webglcontextlost', lost);
    (window as any).__act0 = s; // spike：供 Playwright 读取指标/触发镜头
    return () => { ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', vis); s.dispose(); delete (window as any).__act0; };
  }, []);

  const run = async (n: ShotName) => {
    setVerdict('');
    const r = await api.current!.runShot(n, setHud);
    setVerdict(`${n}: ${r.error ?? 'PASS（fov/距离联动断言通过）'}`);
  };

  if (err) return <div className="p-6 text-xs text-amber-400 border border-[#2A2E38] rounded-xl">3D 样机不可用：{err}。降级为上方静态规范。</div>;
  return (
    <div className="space-y-3">
      <div ref={wrap} className="relative w-full aspect-video max-h-[70vh] rounded-xl overflow-hidden border border-[#2A2E38] bg-black">
        <canvas ref={cv} className="w-full h-full block" aria-label="ACT0 云海单门 3D 样机" />
        {hud && <div className="absolute left-3 bottom-3 font-mono text-[11px] text-[#F3E5AB] bg-black/50 px-2 py-1 rounded">
          dist {hud.dist.toFixed(2)} · fov {hud.fov.toFixed(1)}° · frame {hud.frame.toFixed(2)}
        </div>}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button onClick={() => run('dive')} className="px-3 py-1.5 rounded bg-[#2D3342] text-[#F3E5AB]">Camera Dive</button>
        <button onClick={() => run('dolly')} className="px-3 py-1.5 rounded bg-[#2D3342] text-[#F3E5AB]">Dolly Zoom</button>
        <button onClick={() => { api.current!.reset(); setHud(null); setVerdict(''); }} className="px-3 py-1.5 rounded bg-[#1F242E] text-[#9CA3AF]">复位</button>
        <span className="font-mono text-[#9CA3AF]">{verdict}</span>
      </div>
    </div>
  );
}
