"use client";

import { useEffect, useRef, useState } from "react";
import { compactMoney, formatMoney } from "@/core/util/money";
import { useI18n } from "@/state/i18n-provider";

/** The last seven days of sales as bars; tap or drag across them to read a day. */
export function SalesChart({ points }: { points: number[] }) {
  const { lang } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState(points.length - 1);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const H = 176;
  const top = 34;
  const bottom = 24;
  const ih = H - top - bottom;
  const n = points.length;
  const max = Math.max(...points) * 1.12 || 1;
  const slot = width / n;
  const bw = Math.min(28, slot * 0.52);
  const X = (i: number) => slot * i + slot / 2;
  const Y = (v: number) => top + ih - (v / max) * ih;
  const label = (i: number) => {
    if (i === n - 1) return lang === "bn" ? "আজ" : "Today";
    const d = new Date();
    d.setDate(d.getDate() - (n - 1 - i));
    return d.toLocaleDateString(lang === "bn" ? "bn-BD" : "en-US", { weekday: "short" });
  };
  const pick = (clientX: number) => {
    const r = box.current!.getBoundingClientRect();
    setSelected(Math.max(0, Math.min(n - 1, Math.floor((clientX - r.left) / (r.width / n)))));
  };

  const value = points[selected];
  const text = formatMoney(value);
  const tw = text.length * 7.6 + 22;
  const cx = X(selected);
  const tx = Math.min(width - tw / 2 - 2, Math.max(tw / 2 + 2, cx));
  const ty = Math.max(2, Y(value) - 38);

  return (
    <div id="h-chart" ref={box} onPointerDown={(e) => pick(e.clientX)} onPointerMove={(e) => e.buttons && pick(e.clientX)}>
      {width > 0 && (
        <svg width={width} height={H} viewBox={`0 0 ${width} ${H}`}>
          <defs>
            <linearGradient id="bg-on" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--brand)" stopOpacity="0.88" />
              <stop offset="1" stopColor="var(--brand)" />
            </linearGradient>
          </defs>
          {[0, 0.5, 1].map((f) => {
            const y = top + ih - f * ih;
            return (
              <g key={f}>
                <line className="gl" x1="0" x2={width} y1={y} y2={y} />
                {f > 0 && (
                  <text x="0" y={y - 5}>
                    {compactMoney(Math.round((max * f) / 1000) * 1000)}
                  </text>
                )}
              </g>
            );
          })}
          {points.map((v, i) => {
            const h = Math.max(4, (v / max) * ih);
            return <rect key={i} className={`cb ${i === selected ? "on" : ""}`} x={X(i) - bw / 2} y={top + ih - h} width={bw} height={h} rx={8} />;
          })}
          {points.map((_, i) => (
            <text key={i} className={i === selected ? "on" : ""} x={X(i)} y={H - 6} textAnchor="middle">
              {label(i)}
            </text>
          ))}
          <g className="tip">
            <rect x={tx - tw / 2} y={ty} width={tw} height={26} rx={9} style={{ fill: "var(--dark-btn)" }} />
            <path d={`M${cx - 5},${ty + 26} L${cx},${ty + 32} L${cx + 5},${ty + 26}Z`} style={{ fill: "var(--dark-btn)" }} />
            <text x={tx} y={ty + 17} textAnchor="middle" style={{ fill: "var(--dark-btn-ink)", fontWeight: 600, fontSize: 12 }}>
              {text}
            </text>
          </g>
        </svg>
      )}
    </div>
  );
}
